output "vpc_id" {
  description = "Identifiant du VPC"
  value       = module.vpc.vpc_id
}

output "eks_cluster_name" {
  description = "Nom du cluster EKS"
  value       = module.eks.cluster_name
}

output "eks_cluster_endpoint" {
  description = "Point d'accès API Kubernetes EKS"
  value       = module.eks.cluster_endpoint
}

output "rds_endpoint" {
  description = "Endpoint PostgreSQL RDS"
  value       = aws_db_instance.postgres.endpoint
}

output "ecr_frontend_url" {
  description = "URL du dépôt ECR frontend"
  value       = aws_ecr_repository.frontend.repository_url
}

output "ecr_backend_url" {
  description = "URL du dépôt ECR backend"
  value       = aws_ecr_repository.backend.repository_url
}
