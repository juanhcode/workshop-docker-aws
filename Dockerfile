# Imagen base oficial de Nginx (liviana, basada en Alpine Linux)
FROM nginx:stable-alpine

# Versión de la app (se puede cambiar al construir: --build-arg APP_VERSION=1.1.0)
ARG APP_VERSION=1.0.0
ENV APP_VERSION=${APP_VERSION} \
    ENTORNO="Local"

# Copiar la aplicación web (HTML, CSS y JS) a la carpeta que sirve Nginx
COPY app/ /usr/share/nginx/html/

# Script que se ejecuta al iniciar el contenedor y genera config.js
# con el entorno (variable ENTORNO), el hostname y la versión
COPY docker/40-app-config.sh /docker-entrypoint.d/40-app-config.sh
RUN chmod +x /docker-entrypoint.d/40-app-config.sh

# Nginx escucha en el puerto 80 dentro del contenedor
EXPOSE 80
