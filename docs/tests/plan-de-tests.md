# Plan de tests

## Objectifs

Vérifier les appels API, la gestion de la session, la connexion, les décisions d'acceptation/refus, le rendu sûr des données et l'absence de primitives DOM dangereuses.

## Périmètre

Inclus : `src/api.js`, `src/session.js`, `src/format.js`, connexion, fenêtres d'acceptation/refus, rendu des demandes. Exclus : API serveur, e-mail réel, déploiement VPS et parcours physiques non automatisables.

## Environnement

- Node.js 22
- Vitest 5
- jsdom
- Testing Library DOM/User Event
- Réponses réseau simulées

## Cas de test

| ID | Type | Attendu | Fichier |
|---|---|---|---|
| API-01 | Automatisé | Authorization présent seulement avec un jeton | `tests/api.test.js` |
| API-02 | Automatisé | 401 hors login efface la session | `tests/api.test.js` |
| API-03 | Automatisé | 401 login ne déclenche pas d'expiration | `tests/api.test.js` |
| API-04 | Automatisé | 500 et réseau reçoivent les messages prévus | `tests/api.test.js` |
| API-05 | Automatisé | Réponse non JSON tolérée | `tests/api.test.js` |
| AUTH-01 | Automatisé | Identifiants incorrects et bouton désactivé | `tests/ui.test.js` |
| ACC-01 | Automatisé | Nom obligatoire, aucun appel si vide | `tests/ui.test.js` |
| ACC-02 | Automatisé | Coupure réseau invite à recharger la liste | `tests/ui.test.js` |
| REF-01 | Automatisé | Motif preset envoyé dans le corps JSON | `tests/ui.test.js` |
| SEC-01 | Automatisé | Payload injecté rendu comme texte | `tests/ui.test.js` |
| SEC-02 | Statique | Pas de `innerHTML`, `eval`, `localStorage`, `document.write` | `tests/security.test.js` |

## Critères d'acceptation

- `npm test` termine avec tous les tests passants.
- `npm run test:coverage` produit un rapport réel.
- `npm run build` produit `dist/`.
- Aucun identifiant réel, mot de passe, jeton ou clé n'est présent dans les tests.

## Tests manuels réservés au propriétaire

- Connexion réelle.
- Acceptation d'une demande de test et vérification de l'e-mail.
- Refus avec motif.
- Expiration après une heure d'inactivité côté API.
