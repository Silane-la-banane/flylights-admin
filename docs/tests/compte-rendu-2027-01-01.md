# Compte rendu des tests - 2027-01-01

## Résultats

La suite automatisée compte 12 tests répartis dans 3 fichiers.

| Commande | Résultat |
|---|---|
| `npm test -- --reporter=verbose` | 12 tests réussis |
| `npm run build` | Build Vite réussi, 7 modules transformés |
| `npm run test:coverage` | Rapport généré, 12 tests réussis |

La couverture globale mesurée par V8 est de 52,62 % des instructions, 33,55 % des branches, 52,83 % des fonctions et 54,42 % des lignes.

## Écart connu

La couverture globale est principalement limitée par les fonctions d'affichage du fichier unique `src/main.js`. Les chemins API, session et sécurité ciblés par les tests sont vérifiés sans données ni jetons réels.

## À réaliser manuellement

Les tests manuels réservés au propriétaire restent à renseigner après exécution sur l'environnement réel.
