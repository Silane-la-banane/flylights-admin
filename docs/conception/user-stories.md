# User stories administrateur

1. **Connexion** — Je veux saisir mes identifiants pour accéder à l'administration. Critères : `401` affiche « Identifiants incorrects », le bouton est désactivé pendant l'appel. Référence : `renderLogin`, `src/main.js`.
2. **Compteurs** — Je veux voir les compteurs par statut. Critères : les onglets En attente, Acceptées et Refusées affichent les données API. Référence : `renderApp`, `loadCounts`.
3. **Liste** — Je veux parcourir les demandes. Critères : pagination, actualisation et états vide/chargement. Référence : `loadRequests`, `renderRequests`.
4. **Détail** — Je veux consulter toutes les informations utiles. Critères : identité, demande, état et aides à la décision sont affichés sans injection. Référence : `renderDetail`, `escapeForDom`.
5. **Acceptation de compagnie** — Je veux saisir le nom de compagnie obligatoire. Critères : champ obligatoire, aucun appel quand vide. Référence : `openAcceptDialog`.
6. **Refus avec motif** — Je veux choisir ou saisir un motif. Critères : preset envoyé ou motif personnalisé jusqu'à 500 caractères. Référence : `openRefuseDialog`.
7. **Notification e-mail** — Je veux être informé qu'un e-mail est envoyé après acceptation. Critères : message de succès visible. Référence : `showOperationSuccess`.
8. **Session expirée** — Je veux être ramené à la connexion avec un message. Critères : tout 401 hors login efface le jeton de session. Référence : `src/api.js`.
9. **Déconnexion** — Je veux fermer la session. Critères : appel logout best effort puis suppression du jeton. Référence : bouton Déconnecter dans `renderApp`.
