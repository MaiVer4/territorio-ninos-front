#!/bin/sh
set -eu

if [ "${NGINX_PROFILE:-https}" = "lan" ] && [ -f /etc/nginx/templates/nginx.lan.conf ]; then
  cp /etc/nginx/templates/nginx.lan.conf /etc/nginx/conf.d/default.conf
fi

if [ ! -f /etc/nginx/ssl/nginx.crt ] || [ ! -f /etc/nginx/ssl/nginx.key ]; then
  LAN_IP="${LAN_IP:-192.168.1.15}"
  mkdir -p /etc/nginx/ssl
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/nginx.key \
    -out /etc/nginx/ssl/nginx.crt \
    -subj "/C=CO/ST=Valle/L=Cali/O=Territorio/CN=${LAN_IP}" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:${LAN_IP}"
  chmod 600 /etc/nginx/ssl/nginx.key
fi

exec nginx -g "daemon off;"
