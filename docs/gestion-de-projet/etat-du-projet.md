# État du projet

## Périmètre

Le périmètre volontairement limité est la gestion des demandes de création de compte employé : liste, consultation, acceptation et refus.

Aucune gestion des voyageurs, vols, billets, paiements ou administrateurs n'est prévue.

## Manques

- Guide propriétaire Caddy et scripts `deploy.sh` / `rollback.sh` non présents dans le dépôt.
- Vérification Docker locale impossible dans l'environnement actuel.
- Tests manuels réels à conduire par le propriétaire.

## Risques

- Incohérence CSP si les en-têtes locaux diffèrent du bloc Caddy réel.
- Dépendance à la disponibilité de l'API externe.
- Absence de données réelles dans les tests automatisés.
- Expiration de session à valider avec la durée configurée côté API.
