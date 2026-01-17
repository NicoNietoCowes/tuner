#!/bin/bash
set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

STACK_NAME="tuner-app"
REGION="${AWS_REGION:-us-east-1}"
SCRIPT_DIR="$(dirname "$0")"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo -e "${YELLOW}Desplegando sitio...${NC}"

# Verificar que AWS CLI está configurado
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo -e "${RED}Error: AWS CLI no está configurado correctamente${NC}"
    exit 1
fi

# Obtener nombre del bucket y distribution ID desde CloudFormation
echo "Obteniendo configuración desde CloudFormation..."
BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' \
    --output text)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDistributionId`].OutputValue' \
    --output text)

WEBSITE_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' \
    --output text)

if [ -z "$BUCKET_NAME" ]; then
    echo -e "${RED}Error: No se encontró el bucket. ¿Desplegaste la infraestructura primero?${NC}"
    echo "Ejecuta: ./infra/deploy-infra.sh"
    exit 1
fi

echo "Bucket: $BUCKET_NAME"
echo "Distribution: $DISTRIBUTION_ID"
echo ""

# Build del proyecto
echo -e "${YELLOW}Compilando proyecto...${NC}"
cd "$PROJECT_DIR"
npm run build

# Subir archivos a S3
echo ""
echo -e "${YELLOW}Subiendo archivos a S3...${NC}"
aws s3 sync dist/ "s3://$BUCKET_NAME" \
    --delete \
    --region "$REGION" \
    --cache-control "public, max-age=31536000, immutable" \
    --exclude "index.html"

# index.html con cache corto (para actualizaciones rápidas)
aws s3 cp dist/index.html "s3://$BUCKET_NAME/index.html" \
    --region "$REGION" \
    --cache-control "public, max-age=0, must-revalidate"

# Invalidar cache de CloudFront
echo ""
echo -e "${YELLOW}Invalidando cache de CloudFront...${NC}"
INVALIDATION_ID=$(aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" \
    --paths "/*" \
    --query 'Invalidation.Id' \
    --output text)

echo "Invalidation ID: $INVALIDATION_ID"

# Resultado final
echo ""
echo -e "${GREEN}¡Deploy completado exitosamente!${NC}"
echo ""
echo -e "URL: ${GREEN}$WEBSITE_URL${NC}"
echo ""
echo "Nota: La invalidación de CloudFront puede tardar unos minutos en propagarse."
