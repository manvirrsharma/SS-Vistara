#!/bin/bash
set -e

echo "=== 1. Locating PM2, Node, and NPM ==="
# Look for PM2 in typical aaPanel, nvm, and standard locations
PM2_BIN=$(which pm2 2>/dev/null || true)

if [ -z "$PM2_BIN" ]; then
    for path in \
        /www/server/nodejs/v*/bin/pm2 \
        /root/.nvm/versions/node/v*/bin/pm2 \
        /usr/local/bin/pm2 \
        /usr/bin/pm2 \
        /root/.npm-global/bin/pm2 \
        /root/.local/share/pnpm/pm2 \
        /root/.bun/bin/pm2; do
        if [ -f "$path" ] && [ -x "$path" ]; then
            PM2_BIN="$path"
            break
        fi
    done
fi

if [ -z "$PM2_BIN" ]; then
    PM2_FOUND=$(find /www/server/nodejs /root/.nvm /usr -name pm2 -type f -perm /111 2>/dev/null | head -n 1 || true)
    if [ -n "$PM2_FOUND" ]; then
        PM2_BIN="$PM2_FOUND"
    fi
fi

if [ -z "$PM2_BIN" ]; then
    echo "PM2 not found in pre-defined paths. Installing via npm..."
    npm install -g pm2
    PM2_BIN=$(which pm2 2>/dev/null || true)
fi

echo "Using PM2 at: $PM2_BIN"

echo "=== 2. Creating Database (if not exists) ==="
sudo -u postgres psql -c "CREATE DATABASE estatecore_db;" 2>/dev/null || true

echo "=== 3. Installing dependencies ==="
cd /www/wwwroot/estatecore.manvirr.org
npm install

echo "=== 4. Setting up Prisma schema & client ==="
npx prisma db push
npx prisma db seed 2>/dev/null || true

echo "=== 5. Building Next.js application ==="
npm run build

echo "=== 6. Creating Upload Directory ==="
mkdir -p /www/wwwroot/estatecore.manvirr.org/storage/uploads

echo "=== 7. Starting Application on Port 3018 with PM2 ==="
"$PM2_BIN" delete estatecore 2>/dev/null || true
"$PM2_BIN" start npm --name "estatecore" -- start -- -p 3018
"$PM2_BIN" save

echo "=== 8. Configuring Nginx Reverse Proxy ==="
mkdir -p /www/server/panel/vhost/nginx/proxy/estatecore.manvirr.org

cat << 'NGINX_EOF' > /www/server/panel/vhost/nginx/proxy/estatecore.manvirr.org/estatecore.manvirr.org.conf
#PROXY-START/
location ^~ /
{
    proxy_pass http://127.0.0.1:3018;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header REMOTE-HOST $remote_addr;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_http_version 1.1;
    add_header X-Cache $upstream_cache_status;
    set $static_file 0;
    if ( $uri ~* "\.(gif|png|jpg|css|js|woff|woff2|svg|ico)$" )
    {
        set $static_file 1;
        expires 1m;
    }
    if ( $static_file = 0 )
    {
        add_header Cache-Control no-cache;
    }
}
#PROXY-END/
NGINX_EOF

if ! grep -q "proxy/estatecore.manvirr.org" /www/server/panel/vhost/nginx/estatecore.manvirr.org.conf; then
    sed -i '/enable-php-00.conf;/i \    include /www/server/panel/vhost/nginx/proxy/estatecore.manvirr.org/*.conf;' /www/server/panel/vhost/nginx/estatecore.manvirr.org.conf
fi

echo "=== 9. Testing & Reloading Nginx ==="
nginx -t && nginx -s reload

echo "=== DEPLOYMENT COMPLETED SUCCESSFULLY ==="
echo "Application running on port 3018: https://estatecore.manvirr.org"
"$PM2_BIN" status
