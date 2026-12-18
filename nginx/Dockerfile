FROM node:24-alpine AS frontend-builder

WORKDIR /app

ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

FROM nginx:1.27-alpine AS runner

RUN rm -f /etc/nginx/conf.d/default.conf \
  && mkdir -p /var/www/certbot /etc/letsencrypt /etc/nginx/snippets /etc/nginx/smackgym-templates

COPY --from=frontend-builder /app/dist /usr/share/nginx/html
COPY nginx/snippets/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY nginx/templates /etc/nginx/smackgym-templates
COPY nginx/entrypoint.sh /usr/local/bin/smackgym-nginx-entrypoint.sh

RUN chmod +x /usr/local/bin/smackgym-nginx-entrypoint.sh

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["wget", "-qO-", "http://127.0.0.1/nginx-health"]

ENTRYPOINT ["/usr/local/bin/smackgym-nginx-entrypoint.sh"]
