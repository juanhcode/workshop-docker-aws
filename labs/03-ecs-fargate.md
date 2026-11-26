# Lab 3 · Amazon ECR + Amazon ECS con AWS Fargate (AWS CloudShell)

![Arquitectura del Lab 3](../docs/arquitectura/lab3-ecs-fargate.png)

**Objetivo:** pasar de ejecutar contenedores a mano a que un servicio administrado los ejecute y los mantenga vivos.

**Dónde:** abre **AWS CloudShell** (ícono `>_` en la barra superior de la consola) en la región **us-east-1**. Ya trae AWS CLI, Docker y tus credenciales.

> CloudShell se cierra tras unos 20–30 minutos sin uso, y las variables de shell se pierden. Si pasa, vuelve a ejecutar el **Paso 0.1** y el comando para recuperar `SG_ID` del **Paso 0.3**.

## Paso 0 · Preparar el entorno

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

## Pasos 1–4 · Llevar la imagen de Docker Hub a Amazon ECR

```bash
# 1. Crear el repositorio
aws ecr create-repository --repository-name mi-app --region us-east-1

# 2. Autenticarse en ECR
aws ecr get-login-password --region us-east-1 | \
docker login --username AWS --password-stdin \
${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com

# 3. Traer la imagen (la misma de los Labs 1 y 2) y etiquetarla para ECR
docker pull --platform linux/amd64 juanhoyos/workshop-docker-aws:1.0
docker tag juanhoyos/workshop-docker-aws:1.0 \
${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/mi-app:1.0

# 4. Subirla
docker push ${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/mi-app:1.0
```

> ¿Publicaste tu imagen en el Lab 1? Reemplaza `juanhoyos` por tu usuario de Docker Hub.

## Pasos 5–6 · Cluster y Task Definition

```bash
# 5. Crear el cluster
aws ecs create-cluster --cluster-name mi-cluster-docker --region us-east-1

# 6. Crear task-definition.json (${ACCOUNT_ID} se reemplaza automáticamente)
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

## Paso 7 · Crear el Service con Fargate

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

## Paso 8 · Verificar y abrir la app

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

## Limpieza (evitar costos)

```bash
aws ecs update-service --cluster mi-cluster-docker --service mi-app-service \
  --desired-count 0 --region us-east-1
aws ecs delete-service --cluster mi-cluster-docker --service mi-app-service \
  --force --region us-east-1

# Esperar a que el servicio y su tarea terminen (1-2 minutos)
aws ecs wait services-inactive --cluster mi-cluster-docker \
  --services mi-app-service --region us-east-1

aws ecs delete-cluster --cluster mi-cluster-docker --region us-east-1
aws ecr delete-repository --repository-name mi-app --force --region us-east-1
aws ec2 delete-security-group --group-id $SG_ID --region us-east-1
```

Si `delete-security-group` responde `DependencyViolation`, la interfaz de red de la tarea aún se está liberando: espera un minuto y repite.
