// Valor por defecto si abres index.html sin Docker.
// Dentro del contenedor este archivo se reemplaza al iniciar (docker/40-app-config.sh).
window.APP_CONFIG = {
  entorno: "Sin contenedor (archivo local)",
  hostname: "—",
  version: "dev",
  iniciado: ""
};
