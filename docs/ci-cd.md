# Intégration continue et livraison

```mermaid
flowchart LR
  A[Push ou PR] --> B[npm ci]
  B --> C[ESLint]
  C --> D[Tests avec couverture]
  D --> E[Build Vite]
  E --> F[Artefacts]
  B --> G[Audit npm]
  B --> H[Build Docker]
  I[Tag v*] --> J[Build dist]
  J --> K[Archive release GitHub]
```

- `quality` installe les dépendances, lance le lint, les tests avec couverture puis le build.
- `audit` vérifie les dépendances de production au seuil `high`.
- `docker` vérifie que l'image peut être construite, sans publication.
- `release` archive `dist/` dans une release GitHub lors d'un tag `v*`; aucune mise en ligne automatique n'est effectuée.

Les rapports de couverture et `dist/` sont disponibles dans l'artéfact `quality-artifacts`.
