# Docker: de local a AWS 🐳 → ☁️

Workshop práctico del **AWS Student Builder Group · Universidad del Valle**. Construye **una** imagen Docker y ejecútala en tres entornos: tu computador, Amazon EC2 y Amazon ECS con AWS Fargate.

> Todos los comandos de este tutorial se probaron de punta a punta, en local y en AWS (región us-east-1).

| Lab | Entorno | Terminal |
|---|---|---|
| [1](#lab-1--docker-en-local-windows--powershell) | Tu computador (Windows) | PowerShell + Docker Desktop |
| [2](#lab-2--docker-en-amazon-ec2-ec2-instance-connect) | Amazon EC2 (Amazon Linux 2023) | EC2 Instance Connect o AWS CloudShell |
| [3](#lab-3--amazon-ecr--amazon-ecs-con-aws-fargate-aws-cloudshell) | Amazon ECS con AWS Fargate | AWS CloudShell |

## La app

![La app ejecutándose en local](docs/app-local.png)

Es una página en **HTML, CSS y JS**, servida por **Nginx** dentro de un contenedor. Muestra en qué entorno se ejecuta, el hostname del contenedor y la versión de la imagen.

El entorno se define al ejecutar el contenedor con la variable `ENTORNO`. La imagen es siempre la misma; solo cambia su configuración.

```
workshop-docker-aws/
├── app/                    index.html, styles.css, app.js
├── docker/40-app-config.sh genera config.js al arrancar (lee ENTORNO)
├── Dockerfile
├── ecs/                    task-definition.json de referencia
├── labs/                   cada lab en su propio archivo
├── docs/                   capturas y diagramas de arquitectura
└── presentacion/           diapositivas del workshop (PPTX y PDF)
```

Imagen publicada en Docker Hub (amd64 y arm64): [`juanhoyos/workshop-docker-aws:1.0`](https://hub.docker.com/r/juanhoyos/workshop-docker-aws)

---

# Tutorial

## Lab 1 · Docker en local (Windows + PowerShell)

![Arquitectura del Lab 1](docs/arquitectura/lab1-local.png)

**Objetivo:** ejecutar Nginx desde Docker Hub (Parte A) y luego construir y ejecutar tu propia imagen con la app del workshop (Parte B).

**Prerrequisitos:**
- Windows 10/11 con **Docker Desktop** (WSL 2) en ejecución.
- **PowerShell** abierto.
- **Git**, o descargar el ZIP del repositorio.
- Puerto **8080** libre.

> Si Docker Desktop no arranca: ejecuta `wsl --install` en PowerShell como administrador, reinicia y verifica que la virtualización esté habilitada en la BIOS.

### Parte A · Nginx desde Docker Hub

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

### Parte B · Construye y ejecuta tu propia imagen

```powershell
## 1. Descargar el código (o en GitHub: Code > Download ZIP y descomprimir)
git clone https://github.com/juanhcode/workshop-docker-aws.git
cd workshop-docker-aws      ## si bajaste el ZIP: cd workshop-docker-aws-main
ls                          ## debe aparecer el archivo Dockerfile

## 2. Construir la imagen a partir del Dockerfile (¡incluye el punto final!)
docker build -t workshop-docker-aws:1.0 .
docker images               ## verifica que aparezca workshop-docker-aws con TAG 1.0

## 3. Ejecutar la app
docker run -d --name mi-app -p 8080:80 -e ENTORNO=Local workshop-docker-aws:1.0
```

> **¿Error `Unable to find image 'workshop-docker-aws:1.0' locally` / `pull access denied`?** Significa que la imagen no se construyó: el `docker build` falló (casi siempre porque no estabas en la carpeta que contiene el `Dockerfile`, por ejemplo `workshop-docker-aws-main` si descargaste el ZIP, o porque faltó el `.` al final). Entra a la carpeta correcta, repite el paso 2, revisa que termine sin errores y que `docker images` muestre la imagen; luego vuelve a ejecutar el paso 3.

Abre **http://localhost:8080**. La página debe decir **Local** y mostrar el ID del contenedor (compáralo con `docker ps`).

`-e ENTORNO=Local` define una variable de entorno. Al arrancar, el contenedor la escribe en `config.js` y la página la muestra.

#### Opcional · Publicar la imagen en tu Docker Hub

Necesitas una cuenta gratuita en [hub.docker.com](https://hub.docker.com). Reemplaza `<TU_USUARIO>` por tu usuario:

```powershell
docker login
docker tag workshop-docker-aws:1.0 <TU_USUARIO>/workshop-docker-aws:1.0
docker push <TU_USUARIO>/workshop-docker-aws:1.0
```

Si no publicas tu imagen, en los Labs 2 y 3 usa la imagen ya publicada `juanhoyos/workshop-docker-aws:1.0`.

#### Limpieza

```powershell
docker rm -f mi-app
```

---

## Lab 2 · Docker en Amazon EC2 (EC2 Instance Connect)

![Arquitectura del Lab 2](docs/arquitectura/lab2-ec2.png)

**Objetivo:** ejecutar la app del workshop en una instancia EC2, descargándola desde Docker Hub. Es la misma imagen del Lab 1, en otro entorno.

**Región:** N. Virginia (**us-east-1**).

### 1. Lanzar la instancia (consola de AWS)

1. **EC2 → Lanzar instancia.**
2. **AMI:** Amazon Linux 2023. **Tipo:** `t3.micro` (o el que permita tu capa gratuita).
3. **Par de claves:** no es necesario.
4. **Red:** subnet pública con *Asignar IP pública* habilitado.
5. **Security Group nuevo** con estas reglas de entrada:

| Tipo | Puerto | Origen |
|---|---|---|
| HTTP | TCP 80 | `0.0.0.0/0` |
| SSH | TCP 22 | Prefix list `com.amazonaws.us-east-1.ec2-instance-connect` |

> No dejes SSH abierto a `0.0.0.0/0` (el asistente lo propone por defecto). No abras puertos que no necesites.

### 2. Conectarse desde el navegador

**EC2 → Instancias →** selecciona la instancia **→ Conectar → EC2 Instance Connect → Conectar.**

### 3. Instalar Docker y ejecutar la app

```bash
sudo dnf update -y
sudo dnf install docker -y
sudo systemctl start docker
sudo systemctl enable docker
sudo systemctl status docker        # salir con la tecla q

sudo docker pull juanhoyos/workshop-docker-aws:1.0
sudo docker run -d --name mi-app -p 80:80 \
  -e ENTORNO="Amazon EC2" juanhoyos/workshop-docker-aws:1.0
sudo docker ps
```

> ¿Publicaste tu propia imagen en el Lab 1? Usa `<TU_USUARIO>/workshop-docker-aws:1.0`.

### 4. Probar

Abre **http://\<IP_PUBLICA_EC2\>** (está en los detalles de la instancia). Usa `http://`, no `https://`.

La página debe decir **Amazon EC2**. Si no carga, revisa la regla TCP/80 del Security Group y que la instancia tenga IP pública.

### Alternativa · Todo el Lab 2 desde AWS CloudShell

Esto hace lo mismo que los pasos 1 a 3, pero con comandos. La instancia instala Docker y arranca la app sola al iniciar (*user data*).

```bash
VPC_ID=$(aws ec2 describe-vpcs --region us-east-1 \
  --filters Name=isDefault,Values=true --query "Vpcs[0].VpcId" --output text)

PL_ID=$(aws ec2 describe-managed-prefix-lists --region us-east-1 \
  --filters Name=prefix-list-name,Values=com.amazonaws.us-east-1.ec2-instance-connect \
  --query "PrefixLists[0].PrefixListId" --output text)

SG_EC2=$(aws ec2 create-security-group --region us-east-1 \
  --group-name lab2-ec2-sg --description "Lab 2 HTTP y EC2 Instance Connect" \
  --vpc-id $VPC_ID --query GroupId --output text)

aws ec2 authorize-security-group-ingress --region us-east-1 --group-id $SG_EC2 \
  --ip-permissions "IpProtocol=tcp,FromPort=80,ToPort=80,IpRanges=[{CidrIp=0.0.0.0/0}]" \
  "IpProtocol=tcp,FromPort=22,ToPort=22,PrefixListIds=[{PrefixListId=$PL_ID}]"

AMI_ID=$(aws ssm get-parameter --region us-east-1 \
  --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
  --query Parameter.Value --output text)

cat > userdata.sh <<'EOF'
#!/bin/bash
dnf update -y
dnf install docker -y
systemctl start docker
systemctl enable docker
docker run -d --name mi-app -p 80:80 -e ENTORNO="Amazon EC2" juanhoyos/workshop-docker-aws:1.0
EOF

INSTANCE_ID=$(aws ec2 run-instances --region us-east-1 \
  --image-id $AMI_ID --instance-type t3.micro \
  --security-group-ids $SG_EC2 --associate-public-ip-address \
  --user-data file://userdata.sh \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=lab2-docker}]" \
  --query "Instances[0].InstanceId" --output text)

aws ec2 wait instance-running --region us-east-1 --instance-ids $INSTANCE_ID
aws ec2 describe-instances --region us-east-1 --instance-ids $INSTANCE_ID \
  --query "Reservations[0].Instances[0].PublicIpAddress" --output text
```

Espera 1–2 minutos a que termine la instalación y abre **http://\<IP_PUBLICA\>**.

Para limpiar:

```bash
aws ec2 terminate-instances --region us-east-1 --instance-ids $INSTANCE_ID
aws ec2 wait instance-terminated --region us-east-1 --instance-ids $INSTANCE_ID
aws ec2 delete-security-group --region us-east-1 --group-id $SG_EC2
```

### Limpieza

**EC2 → Instancias →** selecciona la instancia **→ Estado de la instancia → Terminar.**

---

## Lab 3 · Amazon ECR + Amazon ECS con AWS Fargate (AWS CloudShell)

![Arquitectura del Lab 3](docs/arquitectura/lab3-ecs-fargate.png)

**Objetivo:** pasar de ejecutar contenedores a mano a que un servicio administrado los ejecute y los mantenga vivos.

**Dónde:** abre **AWS CloudShell** (ícono `>_` en la barra superior de la consola) en la región **us-east-1**. Ya trae AWS CLI, Docker y tus credenciales.

> CloudShell se cierra tras unos 20–30 minutos sin uso, y las variables de shell se pierden. Si pasa, vuelve a ejecutar el **Paso 0.1** y el comando para recuperar `SG_ID` del **Paso 0.3**.

### Paso 0 · Preparar el entorno

**0.1 Variables: cuenta, VPC por defecto y dos subnets públicas**

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

VPC_ID=$(aws ec2 describe-vpcs --region us-east-1 \
  --filters Name=isDefault,Values=true \
  --query "Vpcs[0].VpcId" --output text)

SUBNET_IDS=$(aws ec2 describe-subnets --region us-east-1 \
  --filters Name=vpc-id,Values=$VPC_ID Name=default-for-az,Values=true \
  --query "Subnets[0:2].SubnetId" --output text | tr '\t' ',')

echo $ACCOUNT_ID $VPC_ID $SUBNET_IDS
```

Si `VPC_ID` sale vacío o como `None`, tu cuenta no tiene VPC por defecto. Asigna los valores a mano con `VPC_ID=<VPC_ID>` y `SUBNET_IDS=<SUBNET_ID_1>,<SUBNET_ID_2>`, usando subnets públicas.

**0.2 Rol de ejecución de tareas**

```bash
aws iam get-role --role-name ecsTaskExecutionRole --query Role.Arn --output text
```

Si responde `NoSuchEntity`, créalo:

```bash
cat > ecs-trust-policy.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ecs-tasks.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
EOF
aws iam create-role --role-name ecsTaskExecutionRole \
  --assume-role-policy-document file://ecs-trust-policy.json
aws iam attach-role-policy --role-name ecsTaskExecutionRole \
  --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy
```

Crea también el rol vinculado al servicio de ECS. En una cuenta que nunca ha usado ECS no existe, y sin él falla `create-service`:

```bash
aws iam create-service-linked-role --aws-service-name ecs.amazonaws.com \
  2>/dev/null || echo "El rol de servicio de ECS ya existe"
```

> **AWS Academy (Learner Lab):** normalmente no permite crear roles. Usa un rol que ya exista (por ejemplo `LabRole`) y pon ese nombre en `executionRoleArn` en el Paso 6.

**0.3 Security Group de la tarea (TCP/80)**

El nombre del grupo no puede empezar por `sg-`: AWS reserva ese prefijo para los IDs.

```bash
SG_ID=$(aws ec2 create-security-group --region us-east-1 \
  --group-name mi-app-ecs-sg --description "HTTP para la app en ECS" \
  --vpc-id $VPC_ID --query GroupId --output text)

aws ec2 authorize-security-group-ingress --region us-east-1 \
  --group-id $SG_ID --protocol tcp --port 80 --cidr 0.0.0.0/0
```

Si CloudShell se reinició y el grupo ya existe, recupera su ID:

```bash
SG_ID=$(aws ec2 describe-security-groups --region us-east-1 \
  --filters Name=group-name,Values=mi-app-ecs-sg \
  --query "SecurityGroups[0].GroupId" --output text)
```

### Pasos 1–4 · Llevar la imagen de Docker Hub a Amazon ECR

```bash
## 1. Crear el repositorio
aws ecr create-repository --repository-name mi-app --region us-east-1

## 2. Autenticarse en ECR
aws ecr get-login-password --region us-east-1 | \
docker login --username AWS --password-stdin \
${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com

## 3. Traer la imagen (la misma de los Labs 1 y 2) y etiquetarla para ECR
docker pull --platform linux/amd64 juanhoyos/workshop-docker-aws:1.0
docker tag juanhoyos/workshop-docker-aws:1.0 \
${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/mi-app:1.0

## 4. Subirla
docker push ${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/mi-app:1.0
```

> ¿Publicaste tu imagen en el Lab 1? Reemplaza `juanhoyos` por tu usuario de Docker Hub.

### Pasos 5–6 · Cluster y Task Definition

```bash
## 5. Crear el cluster
aws ecs create-cluster --cluster-name mi-cluster-docker --region us-east-1

## 6. Crear task-definition.json (${ACCOUNT_ID} se reemplaza automáticamente)
cat > task-definition.json <<EOF
{
  "family": "mi-app-task",
  "requiresCompatibilities": ["FARGATE"],
  "networkMode": "awsvpc",
  "cpu": "256",
  "memory": "512",
  "runtimePlatform": { "operatingSystemFamily": "LINUX", "cpuArchitecture": "X86_64" },
  "executionRoleArn": "arn:aws:iam::${ACCOUNT_ID}:role/ecsTaskExecutionRole",
  "containerDefinitions": [{
    "name": "mi-app",
    "image": "${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/mi-app:1.0",
    "portMappings": [{ "containerPort": 80, "protocol": "tcp" }],
    "environment": [{ "name": "ENTORNO", "value": "Amazon ECS Fargate" }]
  }]
}
EOF
cat task-definition.json          # verifica que aparece tu ID de cuenta

aws ecs register-task-definition \
  --cli-input-json file://task-definition.json --region us-east-1
```

### Paso 7 · Crear el Service con Fargate

Copia el bloque tal cual. Las líneas que siguen a `awsvpcConfiguration={\` no deben empezar con espacios.

```bash
aws ecs create-service \
  --cluster mi-cluster-docker \
  --service-name mi-app-service \
  --task-definition mi-app-task \
  --desired-count 1 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={\
subnets=[${SUBNET_IDS}],\
securityGroups=[${SG_ID}],\
assignPublicIp=ENABLED}" \
  --region us-east-1
```

### Paso 8 · Verificar y abrir la app

```bash
aws ecs describe-services --region us-east-1 \
  --cluster mi-cluster-docker --services mi-app-service \
  --query "services[0].[status,runningCount,events[0].message]"

TASK_ARN=$(aws ecs list-tasks --region us-east-1 \
  --cluster mi-cluster-docker --service-name mi-app-service \
  --query "taskArns[0]" --output text)

ENI_ID=$(aws ecs describe-tasks --region us-east-1 \
  --cluster mi-cluster-docker --tasks $TASK_ARN \
  --query "tasks[0].attachments[0].details[?name=='networkInterfaceId'].value" \
  --output text)

aws ec2 describe-network-interfaces --region us-east-1 \
  --network-interface-ids $ENI_ID \
  --query "NetworkInterfaces[0].Association.PublicIp" --output text
```

Abre **http://\<IP_PUBLICA_TAREA\>**. La página debe decir **Amazon ECS Fargate**.

La tarea tarda 1–2 minutos en pasar a `RUNNING`. Si `TASK_ARN` sale como `None`, espera y repite.

| Síntoma | Causa probable |
|---|---|
| `CannotPullContainerError` | La subnet no tiene salida a Internet, falta `assignPublicIp=ENABLED` o el rol de ejecución no es correcto |
| `exec format error` | La arquitectura no es amd64: repite el Paso 3 con `--platform linux/amd64` |
| La página no carga | El Security Group no permite TCP/80 |

### Limpieza (evitar costos)

```bash
aws ecs update-service --cluster mi-cluster-docker --service mi-app-service \
  --desired-count 0 --region us-east-1
aws ecs delete-service --cluster mi-cluster-docker --service mi-app-service \
  --force --region us-east-1

## Esperar a que el servicio y su tarea terminen (1-2 minutos)
aws ecs wait services-inactive --cluster mi-cluster-docker \
  --services mi-app-service --region us-east-1

aws ecs delete-cluster --cluster mi-cluster-docker --region us-east-1
aws ecr delete-repository --repository-name mi-app --force --region us-east-1
aws ec2 delete-security-group --group-id $SG_ID --region us-east-1
```

Si `delete-security-group` responde `DependencyViolation`, la interfaz de red de la tarea aún se está liberando: espera un minuto y repite.

---

## Resultado: la misma imagen en los tres entornos

| Lab 1 · Local | Lab 2 · Amazon EC2 | Lab 3 · ECS + Fargate |
|---|---|---|
| ![Local](docs/app-local.png) | ![EC2](docs/app-ec2.png) | ![ECS Fargate](docs/app-ecs-fargate.png) |

## Al terminar

Elimina los recursos de AWS para evitar costos: el Service y el cluster de ECS, el repositorio de ECR, los Security Groups y la instancia EC2. Los comandos están en la sección **Limpieza** de cada lab.

## Comunidad

- Web: [awsunivalle.dev](https://www.awsunivalle.dev/)
- Eventos: [Meetup del AWS Student Builder Group Univalle](https://www.meetup.com/aws-cloud-club-at-universidad-del-valle-colombia/)
- Certificación: [awsunivalle.dev/certificate](https://www.awsunivalle.dev/certificate)
- Beneficios para estudiantes: [AWS Builder Center Student Rewards](https://builder.aws.com/student-rewards)
