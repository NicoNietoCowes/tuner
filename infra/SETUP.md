# Setup AWS para Tuner App

## Requisitos previos

1. Cuenta de AWS (puedes usar el Free Tier)
2. AWS CLI instalado
3. Git y Node.js

---

## Paso 1: Crear cuenta AWS (si no tenés)

1. Ir a https://aws.amazon.com/
2. Click en "Create an AWS Account"
3. Completar el registro (necesitás tarjeta de crédito, pero el Free Tier es gratis)

---

## Paso 2: Instalar AWS CLI

### Windows (con winget)
```powershell
winget install Amazon.AWSCLI
```

### Windows (instalador)
Descargar de: https://awscli.amazonaws.com/AWSCLIV2.msi

### Mac
```bash
brew install awscli
```

### Linux
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

Verificar instalación:
```bash
aws --version
```

---

## Paso 3: Crear usuario IAM para deploy

1. Ir a AWS Console → IAM → Users → Create user
2. Nombre: `tuner-deploy`
3. Permisos: Attach policies directly
   - `AmazonS3FullAccess`
   - `CloudFrontFullAccess`
   - `AWSCloudFormationFullAccess`
4. Click "Create user"
5. Click en el usuario → Security credentials → Create access key
6. Seleccionar "Command Line Interface (CLI)"
7. Guardar el Access Key ID y Secret Access Key

---

## Paso 4: Configurar AWS CLI

```bash
aws configure
```

Ingresar:
- AWS Access Key ID: (el que guardaste)
- AWS Secret Access Key: (el que guardaste)
- Default region: `us-east-1`
- Default output format: `json`

Verificar que funciona:
```bash
aws sts get-caller-identity
```

---

## Paso 5: Deploy manual (primera vez)

### Desplegar infraestructura
```bash
# Windows (Git Bash o WSL)
bash infra/deploy-infra.sh

# O manualmente:
aws cloudformation deploy \
  --template-file infra/cloudformation.yaml \
  --stack-name tuner-app \
  --parameter-overrides Environment=prod \
  --region us-east-1 \
  --capabilities CAPABILITY_IAM
```

### Desplegar sitio
```bash
bash infra/deploy-site.sh
```

---

## Paso 6: Configurar CI/CD con GitHub Actions (opcional)

Para que el deploy sea automático en cada push a `main`:

### Crear rol IAM para GitHub Actions (OIDC)

1. Ir a IAM → Identity providers → Add provider
2. Provider type: OpenID Connect
3. Provider URL: `https://token.actions.githubusercontent.com`
4. Audience: `sts.amazonaws.com`
5. Click "Add provider"

### Crear rol IAM

1. IAM → Roles → Create role
2. Trusted entity: Web identity
3. Identity provider: `token.actions.githubusercontent.com`
4. Audience: `sts.amazonaws.com`
5. Condition:
   - Key: `token.actions.githubusercontent.com:sub`
   - Condition: StringLike
   - Value: `repo:TU_USUARIO/tuner:*`
6. Permissions:
   - `AmazonS3FullAccess`
   - `CloudFrontFullAccess`
   - `AWSCloudFormationFullAccess`
7. Role name: `tuner-github-actions`
8. Copiar el ARN del rol

### Configurar secret en GitHub

1. GitHub repo → Settings → Secrets and variables → Actions
2. New repository secret
3. Name: `AWS_ROLE_ARN`
4. Value: (el ARN del rol que copiaste)

---

## Costos estimados (Free Tier)

| Servicio | Free Tier | Después |
|----------|-----------|---------|
| S3 | 5GB gratis | ~$0.023/GB |
| CloudFront | 1TB/mes gratis primer año | ~$0.085/GB |
| CloudFormation | Gratis | Gratis |

Para un afinador con poco tráfico, probablemente quede dentro del Free Tier o cueste menos de $1/mes.

---

## Comandos útiles

```bash
# Ver estado del stack
aws cloudformation describe-stacks --stack-name tuner-app

# Ver logs de CloudFront (si están habilitados)
aws logs describe-log-groups

# Eliminar todo (cuidado!)
aws cloudformation delete-stack --stack-name tuner-app
```

---

## Troubleshooting

### "Access Denied" al subir a S3
- Verificar que el usuario IAM tiene los permisos correctos
- Verificar que el bucket existe: `aws s3 ls`

### CloudFormation falla
- Ver eventos: `aws cloudformation describe-stack-events --stack-name tuner-app`
- El nombre del bucket debe ser único globalmente

### El sitio no actualiza
- Verificar que la invalidación de CloudFront terminó
- Puede tardar hasta 5 minutos en propagarse
