variable "project_name" {
  description = "Nom du projet"
  type        = string
  default     = "smarttask"
}

variable "environment" {
  description = "Environnement cible (staging, prod)"
  type        = string
  default     = "staging"
}

variable "aws_region" {
  description = "Région AWS cible"
  type        = string
  default     = "eu-west-3"
}

variable "vpc_cidr" {
  description = "Plage CIDR du VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "eks_version" {
  description = "Version Kubernetes EKS"
  type        = string
  default     = "1.30"
}

variable "eks_node_instance_types" {
  description = "Types d'instances EC2 pour les nœuds EKS"
  type        = list(string)
  default     = ["t3.medium"]
}

variable "db_name" {
  description = "Nom de la base PostgreSQL"
  type        = string
  default     = "smarttask"
}

variable "db_username" {
  description = "Utilisateur administrateur RDS"
  type        = string
  default     = "smarttask_admin"
}

variable "db_password" {
  description = "Mot de passe RDS (fourni via TF_VAR_db_password, jamais versionné)"
  type        = string
  sensitive   = true
}

variable "db_instance_class" {
  description = "Classe d'instance RDS PostgreSQL"
  type        = string
  default     = "db.t3.micro"
}
