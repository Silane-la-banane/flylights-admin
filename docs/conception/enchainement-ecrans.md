# Enchaînement des écrans

```mermaid
stateDiagram-v2
  [*] --> Connexion
  Connexion --> Liste: authentification réussie
  Liste --> Detail: sélectionner une demande
  Detail --> Acceptation: accepter une demande
  Detail --> Refus: refuser une demande
  Acceptation --> Liste: compte créé
  Refus --> Liste: demande refusée
  Liste --> Connexion: déconnexion
  Liste --> Connexion: session expirée
  Detail --> Liste: retour
  Acceptation --> Detail: annuler
  Refus --> Detail: annuler
```

L'implémentation correspondante se trouve dans `src/main.js` : `renderLogin`, `renderApp`, `renderDetail`, `openAcceptDialog`, `openRefuseDialog` et `initialize`.
