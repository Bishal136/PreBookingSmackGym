"""Unit tests for GitHub webhook signature, branch, and source-IP guards."""

import hashlib
import hmac
import importlib.util
import json
from pathlib import Path
import unittest


def load_webhook_module():
    module_path = Path(__file__).resolve().parent / "github-webhook.py"
    spec = importlib.util.spec_from_file_location("github_webhook", module_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


webhook = load_webhook_module()


def sign_payload(secret: str, body: bytes) -> str:
    digest = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


class WebhookEvaluationTests(unittest.TestCase):
    SECRET = "super-secret-webhook-signing-token-1234"

    def test_accepts_valid_push_on_target_branch_from_docker_bridge(self) -> None:
        body = json.dumps({"ref": "refs/heads/main"}).encode("utf-8")
        status, payload, should_deploy = webhook.evaluate_webhook_request(
            method="POST",
            path="/hooks/deploy",
            expected_path="/hooks/deploy",
            remote_addr="172.18.0.2",
            secret=self.SECRET,
            signature_header=sign_payload(self.SECRET, body),
            event_name="push",
            body=body,
            target_branch="main",
        )
        self.assertEqual(status, 202)
        self.assertTrue(payload["triggered"])
        self.assertTrue(should_deploy)

    def test_rejects_public_source_ip_and_invalid_hmac(self) -> None:
        body = json.dumps({"ref": "refs/heads/main"}).encode("utf-8")
        for untrusted_ip in ("8.8.8.8", "203.0.113.50"):
            status_ip, _, deploy_ip = webhook.evaluate_webhook_request(
                method="POST",
                path="/hooks/deploy",
                expected_path="/hooks/deploy",
                remote_addr=untrusted_ip,
                secret=self.SECRET,
                signature_header=sign_payload(self.SECRET, body),
                event_name="push",
                body=body,
                target_branch="main",
            )
            self.assertEqual(status_ip, 403)
            self.assertFalse(deploy_ip)

        status_sig, _, deploy_sig = webhook.evaluate_webhook_request(
            method="POST",
            path="/hooks/deploy",
            expected_path="/hooks/deploy",
            remote_addr="127.0.0.1",
            secret=self.SECRET,
            signature_header="sha256=deadbeef",
            event_name="push",
            body=body,
            target_branch="main",
        )
        self.assertEqual(status_sig, 401)
        self.assertFalse(deploy_sig)

    def test_handles_ping_and_ignores_other_branches(self) -> None:
        ping_body = b'{"zen":"Keep it logically awesome."}'
        status_ping, payload_ping, deploy_ping = webhook.evaluate_webhook_request(
            method="POST",
            path="/hooks/deploy",
            expected_path="/hooks/deploy",
            remote_addr="127.0.0.1",
            secret=self.SECRET,
            signature_header=sign_payload(self.SECRET, ping_body),
            event_name="ping",
            body=ping_body,
            target_branch="main",
        )
        self.assertEqual(status_ping, 200)
        self.assertEqual(payload_ping["message"], "pong")
        self.assertFalse(deploy_ping)

        dev_body = json.dumps({"ref": "refs/heads/dev"}).encode("utf-8")
        status_dev, payload_dev, deploy_dev = webhook.evaluate_webhook_request(
            method="POST",
            path="/hooks/deploy",
            expected_path="/hooks/deploy",
            remote_addr="172.18.0.3",
            secret=self.SECRET,
            signature_header=sign_payload(self.SECRET, dev_body),
            event_name="push",
            body=dev_body,
            target_branch="main",
        )
        self.assertEqual(status_dev, 200)
        self.assertTrue(payload_dev["ignored"])
        self.assertFalse(deploy_dev)


if __name__ == "__main__":
    unittest.main()
