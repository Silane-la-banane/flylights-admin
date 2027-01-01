# FlyLights — Administration

FlyLights Administration est l’interface web privée qui permet au propriétaire de FlyLights d’examiner les demandes de création de comptes employés.

Les employés de compagnies aériennes et d’aéroports soumettent leur demande depuis le site FlyLights. Depuis cette interface, l’administrateur peut consulter les demandes et les informations utiles à leur examen, puis les accepter ou les refuser. L’acceptation crée le compte employé correspondant.

## Périmètre

L’application sert uniquement à gérer ces demandes : elle ne permet pas de gérer les voyageurs, les vols, les billets, les paiements ou d’autres administrateurs.

## Fonctionnement

Il s’agit d’un site statique, sans serveur applicatif propre. Le navigateur communique avec l’API FlyLights (`https://api.flylights.space`) pour l’authentification et le traitement des demandes. L’accès est réservé à l’administrateur configuré côté API.

## Développement local

```bash
npm install
npm run dev
```

Pour tester localement, l’origine affichée par Vite doit être autorisée temporairement dans la configuration CORS de l’API. Aucun proxy CORS n’est utilisé par ce projet.

Créer un build statique avec `npm run build`. Le contenu généré dans `dist/` peut être déployé sur l’hébergement du site d’administration.

## Conteneur local

```bash
docker compose up --build
```

L'interface est disponible sur `http://localhost:8081`. Les origines locales `http://localhost:8081`, `http://localhost:5173` et `http://localhost:4173` doivent être ajoutées temporairement à `ADMIN_ORIGINS` côté API par le propriétaire, puis retirées après la session de test.

## Documentation

- [Conception](docs/conception/enchainement-ecrans.md)
- [Plan de tests](docs/tests/plan-de-tests.md)
- [Pipeline CI/CD](docs/ci-cd.md)
- [Conteneurisation](docs/containerisation.md)
- [État du projet](docs/gestion-de-projet/etat-du-projet.md)
- [Déploiement](docs/deploiement/README.md)
