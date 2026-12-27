# Déploiement Kubernetes — SmartTask

## 1. Prérequis
- Cluster Kubernetes accessible via `kubectl` (EKS, K3s, KinD ou Docker Desktop).
- `metrics-server` installé pour les Horizontal Pod Autoscalers (HPA).
- Contrôleur Ingress NGINX et `cert-manager` (pour HTTPS en production).

## 2. Création des secrets (jamais versionnés)
```bash
kubectl apply -f kubernetes/namespace.yaml

kubectl -n smarttask create secret generic postgres-secret \
  --from-literal=POSTGRES_PASSWORD='<MOT_DE_PASSE_FORT>'

kubectl -n smarttask create secret generic backend-secret \
  --from-literal=DATABASE_URL='postgresql://smarttask_user:<MOT_DE_PASSE_FORT>@postgres:5432/smarttask?schema=public' \
  --from-literal=JWT_SECRET='<CLE_ALEATOIRE_MIN_32_CARACTERES>'
```

## 3. Déploiement avec Kustomize
Remplacer `OWNER` dans `backend/deployment.yaml` et `frontend/deployment.yaml` par votre organisation/utilisateur GitHub (ou surcharger via Kustomize), puis exécuter :
```bash
kubectl apply -k kubernetes/
kubectl -n smarttask get pods,svc,ingress,hpa
```

## 4. Procédure de rollback (< 5 minutes)
```bash
# Consulter l'historique des révisions
kubectl -n smarttask rollout history deployment/smarttask-backend
kubectl -n smarttask rollout history deployment/smarttask-frontend

# Revenir immédiatement à la version précédente stable
kubectl -n smarttask rollout undo deployment/smarttask-backend
kubectl -n smarttask rollout undo deployment/smarttask-frontend

# Vérifier l'état du retour arrière (en quelques secondes)
kubectl -n smarttask rollout status deployment/smarttask-backend --timeout=120s
kubectl -n smarttask rollout status deployment/smarttask-frontend --timeout=120s
```
