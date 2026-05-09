FROM php:8.4-fpm-alpine

WORKDIR /var/www

# Install system dependencies + netcat for healthcheck waiting
RUN apk add --no-cache \
    git curl libpng-dev oniguruma-dev libxml2-dev \
    zip unzip nginx supervisor netcat-openbsd \
    autoconf g++ make linux-headers

# Install PHP extensions
RUN docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd opcache

# Install Redis extension then clean build tools
RUN pecl install redis \
    && docker-php-ext-enable redis \
    && apk del autoconf g++ make linux-headers

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Copy application
COPY . .

RUN rm -rf /var/www/vendor /var/www/bootstrap/cache/*.php

# Remove any baked-in .env and bootstrap cache
#RUN rm -f /var/www/.env && rm -f /var/www/bootstrap/cache/*.php

# Install PHP dependencies
RUN composer install --no-interaction --optimize-autoloader --no-dev

# Permissions
RUN chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache

# Create nginx runtime dirs
RUN mkdir -p /var/log/nginx /var/run /run/nginx \
    && touch /var/log/nginx/access.log /var/log/nginx/error.log

# Copy config files
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/supervisord.conf /etc/supervisord.conf
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Validate nginx config at build time
RUN nginx -t

EXPOSE 8000

ENTRYPOINT ["/entrypoint.sh"]
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisord.conf"]
