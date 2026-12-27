# Infrastructure as Code — Terraform (AWS)

Ce module Terraform provisionne l'environnement cloud complet pour SmartTask :
- **VPC** multi-AZ avec sous-réseaux publics, privés et dédiés base de données + NAT Gateway.
- **EKS** (cluster Kubernetes managé) avec node group autoscalé.
- **RDS PostgreSQL 16** chiffré, privé et accessible uniquement depuis les nœuds EKS.
- **ECR** (dépôts d'images immuables avec scan activé au push).

## Utilisation
```bash
cd infrastructure/terraform
cp terraform.tfvars.example terraform.tfvars
export TF_VAR_db_password="<MOT_DE_PASSE_FORT>"

terraform init
terraform fmt -check
terraform validate
terraform plan
terraform apply
```

> Ne jamais commiter `terraform.tfvars` ni `terraform.tfstate`. Utiliser un backend distant S3 + DynamoDB en production.
