# Lab 1 · Docker en local (Windows + PowerShell)

![Arquitectura del Lab 1](../docs/arquitectura/lab1-local.png)

**Objetivo:** ejecutar Nginx desde Docker Hub (Parte A) y luego construir y ejecutar tu propia imagen con la app del workshop (Parte B).

**Prerrequisitos:**
- Windows 10/11 con **Docker Desktop** (WSL 2) en ejecución.
- **PowerShell** abierto.
- **Git**, o descargar el ZIP del repositorio.
- Puerto **8080** libre.

> Si Docker Desktop no arranca: ejecuta `wsl --install` en PowerShell como administrador, reinicia y verifica que la virtualización esté habilitada en la BIOS.

## Parte A · Nginx desde Docker Hub

```powershell
docker --version                 # versión de Docker
docker info                      # información del motor
docker pull nginx:latest         # descargar la imagen
docker images                    # imágenes locales
docker run -d --name mi-nginx -p 8080:80 nginx:latest
docker ps                        # contenedores en ejecución
```

Abre **http://localhost:8080** y luego:

```powershell
docker logs mi-nginx             # logs del contenedor
docker stop mi-nginx             # detener
docker start mi-nginx            # iniciar de nuevo
docker ps -a                     # todos los contenedores
docker rm -f mi-nginx            # eliminar (libera el puerto 8080)
```

| Parámetro | Significado |
|---|---|
| `-d` | Ejecución en segundo plano |
| `--name mi-nginx` | Nombre del contenedor |
| `-p 8080:80` | Puerto 8080 del equipo → puerto 80 del contenedor (host:contenedor) |
| `nginx:latest` | Imagen y etiqueta |

## Parte B · Construye y ejecuta tu propia imagen

```powershell
# 1. Descargar el código (o en GitHub: Code > Download ZIP y descomprimir)
git clone https://github.com/juanhcode/workshop-docker-aws.git
cd workshop-docker-aws      # si bajaste el ZIP: cd workshop-docker-aws-main
ls                          # debe aparecer el archivo Dockerfile

# 2. Construir la imagen a partir del Dockerfile (¡incluye el punto final!)
docker build -t workshop-docker-aws:1.0 .
docker images               # verifica que aparezca workshop-docker-aws con TAG 1.0

# 3. Ejecutar la app
docker run -d --name mi-app -p 8080:80 -e ENTORNO=Local workshop-docker-aws:1.0
```

> **¿Error `Unable to find image 'workshop-docker-aws:1.0' locally` / `pull access denied`?** Significa que la imagen no se construyó: el `docker build` falló (casi siempre porque no estabas en la carpeta que contiene el `Dockerfile`, por ejemplo `workshop-docker-aws-main` si descargaste el ZIP, o porque faltó el `.` al final). Entra a la carpeta correcta, repite el paso 2, revisa que termine sin errores y que `docker images` muestre la imagen; luego vuelve a ejecutar el paso 3.

Abre **http://localhost:8080**. La página debe decir **Local** y mostrar el ID del contenedor (compáralo con `docker ps`).

`-e ENTORNO=Local` define una variable de entorno. Al arrancar, el contenedor la escribe en `config.js` y la página la muestra.

### Opcional · Publicar la imagen en tu Docker Hub

Necesitas una cuenta gratuita en [hub.docker.com](https://hub.docker.com). Reemplaza `<TU_USUARIO>` por tu usuario:

```powershell
docker login
docker tag workshop-docker-aws:1.0 <TU_USUARIO>/workshop-docker-aws:1.0
docker push <TU_USUARIO>/workshop-docker-aws:1.0
```

Si no publicas tu imagen, en los Labs 2 y 3 usa la imagen ya publicada `juanhoyos/workshop-docker-aws:1.0`.

### Limpieza

```powershell
docker rm -f mi-app
```

**Siguiente:** [Lab 2 · Docker en Amazon EC2](02-ec2.md)
