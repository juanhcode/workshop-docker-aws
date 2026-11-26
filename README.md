# Docker: de local a AWS 🐳 → ☁️

Workshop práctico: construye **una** imagen Docker y ejecútala en tres entornos.

| Lab | Entorno | Terminal | Tutorial |
|---|---|---|---|
| 1 | Tu computador (Windows) | PowerShell + Docker Desktop | [labs/01-local.md](labs/01-local.md) |
| 2 | Amazon EC2 (Amazon Linux 2023) | EC2 Instance Connect | [labs/02-ec2.md](labs/02-ec2.md) |
| 3 | Amazon ECS con AWS Fargate | AWS CloudShell | [labs/03-ecs-fargate.md](labs/03-ecs-fargate.md) |

![La app ejecutándose en local](docs/app-local.png)

## La app

Es una página sencilla en **HTML, CSS y JS**, servida por **Nginx** dentro de un contenedor. Muestra en qué entorno se está ejecutando, el hostname del contenedor y la versión de la imagen.

El entorno se define al ejecutar el contenedor con la variable `ENTORNO`. La imagen es siempre la misma; solo cambia su configuración.

```
workshop-docker-aws/
├── app/                    index.html, styles.css, app.js
├── docker/40-app-config.sh genera config.js al arrancar (lee ENTORNO)
├── Dockerfile
├── ecs/                    task-definition.json de referencia
├── labs/                   tutorial de los 3 labs
├── docs/                   captura y diagramas de arquitectura
└── presentacion/           diapositivas del workshop (PPTX y PDF)
```

## Inicio rápido

```bash
git clone https://github.com/juanhcode/workshop-docker-aws.git
cd workshop-docker-aws
docker build -t workshop-docker-aws:1.0 .
docker run -d --name mi-app -p 8080:80 -e ENTORNO=Local workshop-docker-aws:1.0
# abrir http://localhost:8080
```

O sin construir, usando la imagen publicada (multi-arquitectura: amd64 y arm64):

```bash
docker run -d --name mi-app -p 8080:80 -e ENTORNO=Local juanhoyos/workshop-docker-aws:1.0
```

Imagen en Docker Hub: [juanhoyos/workshop-docker-aws](https://hub.docker.com/r/juanhoyos/workshop-docker-aws)

## Probado en los tres entornos

Los tres labs se ejecutaron de punta a punta siguiendo este tutorial. Las capturas son reales:

| Lab 1 · Local | Lab 2 · Amazon EC2 | Lab 3 · ECS + Fargate |
|---|---|---|
| ![Local](docs/app-local.png) | ![EC2](docs/app-ec2.png) | ![ECS Fargate](docs/app-ecs-fargate.png) |

## Arquitecturas

| Lab 1 · Local | Lab 2 · EC2 | Lab 3 · ECS Fargate |
|---|---|---|
| ![Lab 1](docs/arquitectura/lab1-local.png) | ![Lab 2](docs/arquitectura/lab2-ec2.png) | ![Lab 3](docs/arquitectura/lab3-ecs-fargate.png) |

## Al terminar

Elimina los recursos de AWS para evitar costos: el Service y el cluster de ECS, el repositorio de ECR, el Security Group de la tarea y la instancia EC2. Los comandos están al final de cada lab.
