#!/bin/bash
set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

STACK_NAME="tuner-app"
ENVIRONMENT="${1:-prod}"
REGION="${AWS_REGION:-us-east-1}"

echo -e "${YELLOW}Desplegando infraestructura...${NC}"
echo "Stack: $STACK_NAME"
echo "Environment: $ENVIRONMENT"
echo "Region: $REGION"
echo ""

# Verificar que AWS CLI está configurado
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo -e "${RED}Error: AWS CLI no está configurado correctamente${NC}"
    echo "Ejecuta: aws configure"
    exit 1
fi

# Desplegar CloudFormation
echo -e "${YELLOW}Creando/actualizando stack CloudFormation...${NC}"
aws cloudformation deploy \
    --template-file "$(dirname "$0")/cloudformation.yaml" \
    --stack-name "$STACK_NAME" \
    --parameter-overrides Environment="$ENVIRONMENT" \
    --region "$REGION" \
    --capabilities CAPABILITY_IAM \
    --no-fail-on-empty-changeset

# Obtener outputs
echo ""
echo -e "${GREEN}Infraestructura desplegada exitosamente${NC}"
echo ""
echo "Outputs:"
aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' \
    --output table
