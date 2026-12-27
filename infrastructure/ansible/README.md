# Automatisation de configuration — Ansible

Ce playbook prépare et sécurise des serveurs Ubuntu pour héberger SmartTask :
- **common** : mises à jour de sécurité, pare-feu UFW (22, 80, 443), `fail2ban`, outils CLI (`jq`, `git`, `htop`).
- **docker** : installation officielle de Docker Engine et Docker Compose v2.
- **kubernetes_tools** : installation de `kubectl` et `helm`.
- **smarttask_app** : création de l'arborescence `/opt/smarttask` et modèle `.env.template`.

## Exécution
```bash
cd infrastructure/ansible
cp inventory.ini.example inventory.ini
# Compléter inventory.ini avec l'IP du serveur cible

ansible-playbook --syntax-check playbook.yml
ansible-playbook -i inventory.ini playbook.yml
```
