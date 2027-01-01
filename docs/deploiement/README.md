# Déploiement du site administrateur

Le build statique est généré dans `dist/` avec Vite 7.
L'environnement de build attendu utilise Node.js 22.
La variable `VITE_API_URL` doit pointer vers l'API publique.
Après mise en ligne, vérifier HTTPS, CSP, `X-Robots-Tag: noindex, nofollow` et chargement de l'interface.
La mise en ligne et le retour arrière restent réalisés par le propriétaire avec les scripts `deploy.sh` et `rollback.sh`.
Ne jamais inscrire de jeton, mot de passe ou clé dans les variables de build.
Avant production : vérifier les origines CORS, les comptes de test, les en-têtes et les logs.
Après mise en ligne : tester connexion, liste, détail, acceptation, refus et déconnexion.

| Élément | Valeur |
|---|---|
| `VITE_API_URL` | URL publique de l'API, sans slash final |
| Node | 22 |
| Vite | 7 |
| Répertoire cible | `/var/www/admin` (document propriétaire) |

## Écart propriétaire

`DEPLOIEMENT_SITE_ADMIN.md`, `deploy.sh` et `rollback.sh` n'ont pas été fournis dans le dépôt disponible. Ils ne sont pas reconstruits de mémoire conformément aux règles de la tâche.
