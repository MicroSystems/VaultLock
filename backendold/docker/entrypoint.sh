#!/bin/sh
set -e

if [ -z "${APP_KEY}" ] || [ "${APP_KEY}" = "base64:GENERATE_WITH_php_artisan_key_generate=" ]; then
    echo ">>> APP_KEY not set or is placeholder — generating one..."
    APP_KEY=$(php -r "echo 'base64:'.base64_encode(random_bytes(32));")
fi

cat > /var/www/.env << ENVFILE
APP_NAME=VaultLock
APP_ENV=${APP_ENV:-production}
APP_KEY=${APP_KEY}
APP_DEBUG=${APP_DEBUG:-false}
APP_URL=${APP_URL:-http://localhost:8000}

LOG_CHANNEL=${LOG_CHANNEL:-stderr}
LOG_LEVEL=${LOG_LEVEL:-error}

DB_CONNECTION=mysql
DB_HOST=${DB_HOST:-mysql}
DB_PORT=${DB_PORT:-3306}
DB_DATABASE=${DB_DATABASE:-vaultlock}
DB_USERNAME=${DB_USERNAME:-vaultlock}
DB_PASSWORD=${DB_PASSWORD:-secret}

BROADCAST_DRIVER=log
CACHE_DRIVER=redis
CACHE_STORE=redis
FILESYSTEM_DISK=local
QUEUE_CONNECTION=redis
SESSION_DRIVER=redis
SESSION_LIFETIME=120

REDIS_HOST=${REDIS_HOST:-redis}
REDIS_PASSWORD=${REDIS_PASSWORD:-redissecret}
REDIS_PORT=${REDIS_PORT:-6379}

MAIL_MAILER=${MAIL_MAILER:-log}
MAIL_HOST=${MAIL_HOST:-localhost}
MAIL_PORT=${MAIL_PORT:-1025}
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_ENCRYPTION=null
MAIL_FROM_ADDRESS=${MAIL_FROM_ADDRESS:-noreply@vaultlock.app}
MAIL_FROM_NAME=VaultLock

ALLOWED_ORIGINS=${ALLOWED_ORIGINS:-http://localhost:5173,http://localhost:80,http://localhost}
SANCTUM_STATEFUL_DOMAINS=${SANCTUM_STATEFUL_DOMAINS:-localhost,localhost:5173,localhost:80}
ENVFILE

echo ">>> DB_HOST: ${DB_HOST:-mysql}"
echo ">>> DB_USERNAME: ${DB_USERNAME:-vaultlock}"
echo ">>> DB_DATABASE: ${DB_DATABASE:-vaultlock}"

rm -f /var/www/bootstrap/cache/*.php

# Wait until the app user can actually authenticate — not just port open
echo ">>> Waiting for MySQL to accept connections as ${DB_USERNAME:-vaultlock}..."
MAX_TRIES=60
COUNT=0
until php -r "
try {
    \$pdo = new PDO(
        'mysql:host=${DB_HOST:-mysql};port=${DB_PORT:-3306};dbname=${DB_DATABASE:-vaultlock}',
        '${DB_USERNAME:-vaultlock}',
        '${DB_PASSWORD:-secret}',
        [PDO::ATTR_TIMEOUT => 3]
    );
    echo 'ok';
} catch (Exception \$e) {
    exit(1);
}
" 2>/dev/null | grep -q ok; do
    COUNT=$((COUNT+1))
    if [ "$COUNT" -ge "$MAX_TRIES" ]; then
        echo ">>> ERROR: Could not connect to MySQL after ${MAX_TRIES} attempts."
        echo ">>> Check DB_USERNAME, DB_PASSWORD, DB_DATABASE in your .env"
        exit 1
    fi
    echo ">>> MySQL not ready ($COUNT/$MAX_TRIES), retrying in 3s..."
    sleep 3
done

echo ">>> Running migrations..."
php artisan migrate --force --no-interaction 2>&1 || true
php artisan config:clear
php artisan route:clear
php artisan view:clear
echo ">>> Migrations complete."

exec "$@"