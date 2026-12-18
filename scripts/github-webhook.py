#!/usr/bin/env python3
"""Lightweight GitHub webhook listener that triggers scripts/deploy.sh on push."""

from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import hmac
import ipaddress
import json
import os
import subprocess
import sys
import threading
from pathlib import Path
from typing import Callable, Optional


MAX_BODY_BYTES = 1024 * 1024
DEFAULT_PORT = 9000
DEFAULT_PATH = "/hooks/deploy"

TRUSTED_SOURCE_NETS = (
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("fc00::/7"),
)


def is_trusted_source_ip(remote_addr: str) -> bool:
    """Allow only loopback and private RFC1918/Docker-bridge IP addresses."""
    try:
        ip = ipaddress.ip_address(remote_addr.split("%", 1)[0])
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped
    return any(ip in net for net in TRUSTED_SOURCE_NETS)


def verify_github_signature(
    secret: str,
    body: bytes,
    signature_header: Optional[str],
) -> bool:
    """Verify GitHub X-Hub-Signature-256 header using constant-time HMAC comparison."""
    if not secret or not signature_header:
        return False
    if not signature_header.startswith("sha256="):
        return False

    expected = "sha256=" + hmac.new(
        secret.encode("utf-8"),
        body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def evaluate_webhook_request(
    *,
    method: str,
    path: str,
    expected_path: str,
    remote_addr: str,
    secret: str,
    signature_header: Optional[str],
    event_name: Optional[str],
    body: bytes,
    target_branch: str,
) -> tuple[int, dict[str, object], bool]:
    """Validate an incoming webhook request and decide whether to trigger deploy."""
    if path.split("?", 1)[0] != expected_path:
        return HTTPStatus.NOT_FOUND, {"success": False, "message": "Not found"}, False

    if not is_trusted_source_ip(remote_addr):
        return HTTPStatus.FORBIDDEN, {"success": False, "message": "Forbidden source"}, False

    if method != "POST":
        return HTTPStatus.METHOD_NOT_ALLOWED, {"success": False, "message": "POST required"}, False

    if not verify_github_signature(secret, body, signature_header):
        return HTTPStatus.UNAUTHORIZED, {"success": False, "message": "Invalid signature"}, False

    if event_name == "ping":
        return HTTPStatus.OK, {"success": True, "message": "pong"}, False

    if event_name != "push":
        return HTTPStatus.OK, {"success": True, "ignored": True, "reason": "non-push event"}, False

    try:
        payload = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return HTTPStatus.BAD_REQUEST, {"success": False, "message": "Invalid JSON payload"}, False

    expected_ref = f"refs/heads/{target_branch}"
    if not isinstance(payload, dict) or payload.get("ref") != expected_ref:
        return (
            HTTPStatus.OK,
            {"success": True, "ignored": True, "reason": "different branch"},
            False,
        )

    return (
        HTTPStatus.ACCEPTED,
        {"success": True, "triggered": True, "branch": target_branch},
        True,
    )


def create_handler(
    *,
    secret: str,
    expected_path: str,
    target_branch: str,
    trigger_deploy: Callable[[], None],
) -> type[BaseHTTPRequestHandler]:
    """Build a request handler bound to webhook configuration and trigger callback."""

    class WebhookHandler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, data: dict[str, object]) -> None:
            raw = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def do_POST(self) -> None:
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self._send_json(
                    HTTPStatus.BAD_REQUEST,
                    {"success": False, "message": "Invalid Content-Length"},
                )
                return

            if content_length < 0 or content_length > MAX_BODY_BYTES:
                self._send_json(
                    HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                    {"success": False, "message": "Payload too large"},
                )
                return

            body = self.rfile.read(content_length)
            status, payload, should_deploy = evaluate_webhook_request(
                method="POST",
                path=self.path,
                expected_path=expected_path,
                remote_addr=self.client_address[0],
                secret=secret,
                signature_header=self.headers.get("X-Hub-Signature-256"),
                event_name=self.headers.get("X-GitHub-Event"),
                body=body,
                target_branch=target_branch,
            )

            self._send_json(status, payload)

            if should_deploy:
                worker = threading.Thread(target=trigger_deploy, daemon=True)
                worker.start()

        def do_GET(self) -> None:
            status, payload, _ = evaluate_webhook_request(
                method="GET",
                path=self.path,
                expected_path=expected_path,
                remote_addr=self.client_address[0],
                secret=secret,
                signature_header=None,
                event_name=None,
                body=b"",
                target_branch=target_branch,
            )
            self._send_json(status, payload)

        def log_message(self, format: str, *args: object) -> None:
            sys.stdout.write(f"[webhook] {self.client_address[0]} - {format % args}\n")
            sys.stdout.flush()

    return WebhookHandler


def main() -> None:
    secret = os.environ.get("GITHUB_WEBHOOK_SECRET", "").strip()
    if len(secret) < 16:
        sys.stderr.write(
            "[webhook] ERROR: GITHUB_WEBHOOK_SECRET must be set (minimum 16 characters).\n"
        )
        sys.exit(1)

    bind_host = os.environ.get("WEBHOOK_BIND_HOST", "0.0.0.0").strip() or "0.0.0.0"
    port = int(os.environ.get("WEBHOOK_PORT", str(DEFAULT_PORT)))
    expected_path = os.environ.get("WEBHOOK_PATH", DEFAULT_PATH).strip() or DEFAULT_PATH
    target_branch = os.environ.get("DEPLOY_BRANCH", "main").strip() or "main"

    repo_root = Path(__file__).resolve().parent.parent
    deploy_script = Path(
        os.environ.get("DEPLOY_SCRIPT", str(repo_root / "scripts" / "deploy.sh"))
    )

    def run_deploy() -> None:
        env = os.environ.copy()
        env["DEPLOY_BRANCH"] = target_branch
        result = subprocess.run(
            ["bash", str(deploy_script)],
            cwd=str(repo_root),
            env=env,
            check=False,
        )
        if result.returncode != 0:
            sys.stderr.write(
                f"[webhook] Deploy script exited with code {result.returncode}\n"
            )
            sys.stderr.flush()

    handler_cls = create_handler(
        secret=secret,
        expected_path=expected_path,
        target_branch=target_branch,
        trigger_deploy=run_deploy,
    )
    server = ThreadingHTTPServer((bind_host, port), handler_cls)
    sys.stdout.write(
        f"[webhook] Listening on {bind_host}:{port}{expected_path} for branch '{target_branch}'\n"
    )
    sys.stdout.flush()
    server.serve_forever()


if __name__ == "__main__":
    main()
