terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }

  # Décommenter en équipe pour stocker l'état à distance de manière sécurisée
  # backend "s3" {
  #   bucket         = "smarttask-terraform-state"
  #   key            = "prod/terraform.tfstate"
  #   region         = "eu-west-3"
  #   dynamodb_table = "smarttask-terraform-locks"
  #   encrypt        = true
  # }
}
