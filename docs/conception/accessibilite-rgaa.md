# Checklist accessibilité RGAA

| Critère | Statut | Vérification / fichier |
|---|---|---|
| Libellés des champs | Conforme | Champs email, mot de passe, nom de compagnie, motif dans `src/main.js` |
| Alertes annoncées | Conforme | `role="alert"` et `aria-live="assertive"` sur les erreurs ; `role="status"` sur succès |
| Focus dans les dialogues | Conforme | `<dialog>.showModal()` natif |
| Retour du focus | Partiellement vérifié | Le navigateur restaure le focus natif ; test navigateur recommandé |
| Navigation clavier | À vérifier manuellement | Boutons natifs et formulaires |
| Contrastes | À vérifier visuellement | Classes CSS dans `src/styles.css` |
| Cibles tactiles | Conforme | Boutons principaux de 42 px minimum |
| Navigation mobile | À vérifier visuellement | Maquettes 390×844 générées par Playwright |
