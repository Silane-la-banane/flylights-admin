# Conteneurisation vérifiée

Les fichiers `Dockerfile`, `nginx.conf` et `docker-compose.yml` sont fournis pour un environnement reproductible sur Node 22.

La commande prévue est :

```bash
docker compose up --build
```

Vérification attendue :

```bash
curl -I http://localhost:8081/
```

**Résultat réel 2027-01-01 :** Docker n'est pas installé dans l'environnement d'exécution (`docker: command not found`). Le démarrage du conteneur et `curl -I` n'ont donc pas pu être exécutés localement.
