#!/bin/sh
# Se ejecuta automáticamente al arrancar el contenedor (antes de iniciar Nginx).
# Escribe config.js para que la página muestre dónde se está ejecutando.
set -e

limpiar() { printf '%s' "$1" | tr -d '"\\<>'; }

ENTORNO_SEGURO=$(limpiar "${ENTORNO:-Local}")
VERSION_SEGURA=$(limpiar "${APP_VERSION:-dev}")

cat > /usr/share/nginx/html/config.js <<CONFIG
window.APP_CONFIG = {
  entorno: "${ENTORNO_SEGURO}",
  hostname: "$(hostname)",
  version: "${VERSION_SEGURA}",
  iniciado: "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
};
CONFIG

echo "40-app-config.sh: entorno=${ENTORNO_SEGURO} version=${VERSION_SEGURA}"
