FROM nginx:alpine

ENV LAN_IP=192.168.1.15
ENV NGINX_PROFILE=https

RUN apk add --no-cache openssl && \
    mkdir -p /etc/nginx/ssl /etc/nginx/snippets /etc/nginx/templates

COPY nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx.lan.conf /etc/nginx/templates/nginx.lan.conf
COPY docker-entrypoint.sh /docker-entrypoint.sh
COPY dist/territorio-front/browser /usr/share/nginx/html

RUN chmod +x /docker-entrypoint.sh && \
    chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 80 443
ENTRYPOINT ["/docker-entrypoint.sh"]
