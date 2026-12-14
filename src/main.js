import "./styles.css";

const API_URL = (import.meta.env.VITE_API_URL || "https://api.flylights.space").replace(/\/$/, "");
const app = document.querySelector("#app");

let token = sessionStorage.getItem("flylights_admin_token");
let adminMail = "";
let activeStatus = "en_attente";
let requests = [];
let counts = { en_attente: 0, acceptee: 0, refusee: 0 };
let offset = 0;
let loading = false;
let refreshing = null;
let selectedRequest = null;
let loginMessage = "";

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function api(path, options = {}) {
  const headers = { "Accept": "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, "Connexion impossible");
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path !== "/admin/login") {
      clearSession();
      window.setTimeout(() => renderLogin("Votre session a expiré, reconnectez-vous"), 0);
      throw new ApiError(401, "Votre session a expiré, reconnectez-vous");
    }
    if (response.status === 500) throw new ApiError(500, "Erreur serveur, réessayez");
    throw new ApiError(response.status, data?.erreur || "Une erreur est survenue");
  }
  return data;
}

function clearSession() {
  token = null;
  adminMail = "";
  sessionStorage.removeItem("flylights_admin_token");
  requests = [];
  selectedRequest = null;
}

function setToken(value) {
  token = value;
  if (value) sessionStorage.setItem("flylights_admin_token", value);
  else sessionStorage.removeItem("flylights_admin_token");
}

function escapeForDom(value) {
  return String(value ?? "");
}

function formatDate(value, dateOnly = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  if (dateOnly) {
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone: "UTC",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(date);
  }
  return `${new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  }).format(date)} UTC`;
}

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = escapeForDom(text);
  return element;
}

function setAppContent(node) {
  app.replaceChildren(node);
}

function renderLogin(message = loginMessage) {
  clearSession();
  loginMessage = message;
  const wrapper = el("main", "login-page");
  const card = el("section", "login-card");
  card.setAttribute("aria-labelledby", "login-title");

  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark", "FL"), el("span", "brand-name", "FlyLights"));
  card.append(brand, el("h1", "", "Administration"));

  if (message) {
    const alert = el("div", "alert alert-error");
    alert.setAttribute("role", "alert");
    alert.setAttribute("aria-live", "assertive");
    alert.textContent = message;
    card.append(alert);
  }

  const form = el("form", "login-form");
  form.noValidate = true;

  const mailLabel = el("label", "field");
  mailLabel.append(el("span", "field-label", "Adresse e-mail"));
  const mail = el("input");
  mail.type = "email";
  mail.name = "mail";
  mail.autocomplete = "username";
  mail.required = true;
  mailLabel.append(mail);

  const passwordLabel = el("label", "field");
  passwordLabel.append(el("span", "field-label", "Mot de passe"));
  const password = el("input");
  password.type = "password";
  password.name = "mot_de_passe";
  password.autocomplete = "current-password";
  password.required = true;
  passwordLabel.append(password);

  const submit = el("button", "button button-primary", "Se connecter");
  submit.type = "submit";
  form.append(mailLabel, passwordLabel, submit);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = "Connexion...";
    try {
      const result = await api("/admin/login", {
        method: "POST",
        body: JSON.stringify({ mail: mail.value.trim(), mot_de_passe: password.value })
      });
      setToken(result.token);
      loginMessage = "";
      await showApplication();
    } catch (error) {
      let message = error.message;
      if (error.status === 401) message = "Identifiants incorrects";
      renderLogin(message);
    }
  });

  card.append(form);
  wrapper.append(card);
  setAppContent(wrapper);
  mail.focus();
}

async function showApplication() {
  stopAutoRefresh();
  try {
    const me = await api("/admin/me");
    adminMail = me.mail;
  } catch (error) {
    if (error.status === 401) {
      renderLogin(error.message);
      return;
    }
    renderLogin(error.message);
    return;
  }
  await renderApp();
}

async function renderApp() {
  stopAutoRefresh();
  setAppContent(el("main", "app-shell"));
  const shell = app.firstElementChild;
  const header = el("header", "topbar");
  const brand = el("div", "brand brand-small");
  brand.append(el("span", "brand-mark", "FL"), el("span", "brand-name", "FlyLights"));
  const account = el("div", "account");
  account.append(el("span", "account-mail", adminMail));
  const logout = el("button", "button button-quiet", "Se déconnecter");
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    try { await api("/admin/logout", { method: "POST" }); } catch {}
    clearSession();
    stopAutoRefresh();
    renderLogin();
  });
  account.append(logout);
  header.append(brand, account);

  const content = el("div", "content");
  content.append(el("h1", "page-title", "Demandes de compte"));
  const tabs = el("nav", "tabs");
  tabs.setAttribute("aria-label", "Statut des demandes");
  const tabButtons = {};
  const tabLabels = { en_attente: "En attente", acceptee: "Acceptées", refusee: "Refusées" };
  for (const status of ["en_attente", "acceptee", "refusee"]) {
    const button = el("button", "tab");
    button.type = "button";
    button.dataset.status = status;
    button.append(el("span", "", tabLabels[status]), el("span", "tab-count", String(counts[status])));
    button.addEventListener("click", () => {
      activeStatus = status;
      selectedRequest = null;
      offset = 0;
      requests = [];
      renderApp();
    });
    tabButtons[status] = button;
    tabs.append(button);
  }
  tabButtons[activeStatus].classList.add("tab-active");
  tabButtons.en_attente.classList.toggle("tab-attention", counts.en_attente > 0);

  const toolbar = el("div", "toolbar");
  const refresh = el("button", "button button-secondary", "Actualiser");
  refresh.type = "button";
  refresh.addEventListener("click", () => loadRequests(true));
  toolbar.append(refresh);

  const statusRegion = el("section", "request-region");
  statusRegion.id = "request-region";
  content.append(tabs, toolbar, statusRegion);
  shell.append(header, content);

  await loadCounts();
  for (const status of ["en_attente", "acceptee", "refusee"]) {
    tabButtons[status].lastElementChild.textContent = String(counts[status]);
  }
  tabButtons.en_attente.classList.toggle("tab-attention", counts.en_attente > 0);
  await loadRequests(true);
  startAutoRefresh();
}

async function loadCounts() {
  try {
    counts = await api("/admin/demandes/compteurs");
  } catch (error) {
    if (error.status === 401) return renderLogin(error.message);
  }
}

async function loadRequests(replace = false) {
  if (loading) return;
  loading = true;
  if (replace) {
    offset = 0;
    requests = [];
  }
  const region = document.querySelector("#request-region");
  if (!region) return;
  region.replaceChildren();
  region.append(renderLoading());

  try {
    await loadCounts();
    const items = await api(`/admin/demandes?statut=${encodeURIComponent(activeStatus)}&limit=50&offset=${offset}`);
    if (replace) requests = items;
    else requests = requests.concat(items);
    offset += items.length;
    renderRequests(items.length < 50);
  } catch (error) {
    renderRequestsError(error.message);
  } finally {
    loading = false;
  }
}

function renderLoading() {
  const node = el("div", "state-card");
  node.append(el("span", "spinner"), el("p", "", "Chargement des demandes..."));
  return node;
}

function renderRequests(lastPage) {
  const region = document.querySelector("#request-region");
  if (!region) return;
  region.replaceChildren();
  if (requests.length === 0) {
    const labels = { en_attente: "Aucune demande en attente", acceptee: "Aucune demande acceptée", refusee: "Aucune demande refusée" };
    const empty = el("div", "state-card");
    empty.append(el("div", "empty-mark", "✓"), el("p", "", labels[activeStatus]));
    region.append(empty);
    return;
  }

  const list = el("div", "request-list");
  for (const request of requests) {
    const row = el("button", "request-row");
    row.type = "button";
    row.setAttribute("aria-label", `Voir la demande de ${request.prenom || ""} ${request.nom}`);
    const identity = el("div", "request-identity");
    identity.append(
      el("strong", "", `${request.prenom || ""} ${request.nom}`.trim()),
      el("span", "request-mail", request.mail)
    );
    const target = el("div", "request-target");
    const type = request.type === "compagnie" ? "Compagnie" : "Aéroport";
    target.append(el("span", "type-badge", type));
    target.append(el("strong", "", request.type === "compagnie"
      ? (request.nom_compagnie || "—")
      : `${request.aeroport_nom || request.iata_aeroport || "—"}`));
    const date = el("time", "request-date", formatDate(request.date_demande));
    const warnings = el("div", "warning-flags");
    if (request.mail_deja_utilise) warnings.append(el("span", "warning-pill", "Mail déjà utilisé"));
    if (request.compagnie_similaire) warnings.append(el("span", "warning-pill", "Nom similaire"));
    row.append(identity, target, warnings, date);
    row.addEventListener("click", () => renderDetail(request));
    list.append(row);
  }
  region.append(list);

  if (!lastPage) {
    const loadMore = el("button", "button button-secondary load-more", "Charger plus");
    loadMore.type = "button";
    loadMore.addEventListener("click", () => loadRequests(false));
    region.append(loadMore);
  }
}

function renderRequestsError(message) {
  const region = document.querySelector("#request-region");
  if (!region) return;
  region.replaceChildren();
  const state = el("div", "state-card");
  state.append(el("p", "error-text", message));
  const retry = el("button", "button button-secondary", "Réessayer");
  retry.type = "button";
  retry.addEventListener("click", () => loadRequests(true));
  state.append(retry);
  region.append(state);
}

function startAutoRefresh() {
  stopAutoRefresh();
  refreshing = window.setInterval(() => {
    if (!document.hidden && token) loadRequests(true);
  }, 60000);
}

function stopAutoRefresh() {
  if (refreshing) window.clearInterval(refreshing);
  refreshing = null;
}

function detailSection(title, entries) {
  const section = el("section", "detail-section");
  section.append(el("h2", "", title));
  const grid = el("dl", "detail-grid");
  for (const [label, value] of entries) {
    const group = el("div", "detail-item");
    group.append(el("dt", "", label), el("dd", "", value ?? "—"));
    grid.append(group);
  }
  section.append(grid);
  return section;
}

function renderDetail(request) {
  selectedRequest = request;
  stopAutoRefresh();
  setAppContent(el("main", "app-shell"));
  const shell = app.firstElementChild;

  const header = el("header", "topbar");
  const brand = el("div", "brand brand-small");
  brand.append(el("span", "brand-mark", "FL"), el("span", "brand-name", "FlyLights"));
  const back = el("button", "button button-quiet", "← Demandes");
  back.type = "button";
  back.addEventListener("click", () => { renderApp(); startAutoRefresh(); });
  const account = el("div", "account");
  account.append(el("span", "account-mail", adminMail), back);
  header.append(brand, account);

  const content = el("div", "content detail-content");
  content.append(el("p", "eyebrow", "Demande"));
  content.append(el("h1", "page-title", `${request.prenom || ""} ${request.nom}`.trim()));

  const statusText = { en_attente: "En attente", acceptee: "Acceptée", refusee: "Refusée" }[request.statut];
  content.append(detailSection("Identité", [
    ["Nom", request.nom],
    ["Prénom", request.prenom],
    ["Adresse e-mail", request.mail],
    ["Téléphone", request.telephone],
    ["Date de naissance", formatDate(request.date_naissance, true)]
  ]));

  const demandeEntries = request.type === "compagnie"
    ? [["Type", "Compagnie"], ["Nom de la compagnie", request.nom_compagnie]]
    : [["Type", "Aéroport"], ["Code IATA", request.iata_aeroport],
      ["Matricule", request.matricule_aeroport], ["Aéroport", request.aeroport_nom],
      ["Ville", request.aeroport_ville]];
  content.append(detailSection("Demande", demandeEntries));
  content.append(detailSection("État", [
    ["Statut", statusText],
    ["Date de demande", formatDate(request.date_demande)],
    ["Date de traitement", formatDate(request.date_traitement)],
    ["Motif de refus", request.motif_refus],
    ["Compte créé", request.id_utilisateur ? String(request.id_utilisateur) : "—"]
  ]));

  const alerts = el("section", "detail-section");
  alerts.append(el("h2", "", "Aides à la décision"));
  if (request.mail_deja_utilise) {
    alerts.append(el("div", "decision-alert decision-danger",
      "Un compte existe déjà avec cette adresse e-mail. L'acceptation sera refusée."));
  }
  if (request.type === "compagnie" && request.employes_meme_compagnie === 0) {
    alerts.append(el("div", "decision-alert",
      "Aucun employé n'est encore inscrit pour cette compagnie. Vérifiez qu'elle existe."));
  }
  if (request.compagnie_similaire) {
    alerts.append(el("div", "decision-alert",
      `Une compagnie existe déjà sous le nom « ${request.compagnie_similaire} » : l'écriture demandée diffère. Les employés de la même compagnie doivent avoir exactement le même nom.`));
  }
  if (request.type === "aeroport" && request.employes_meme_aeroport === 0) {
    alerts.append(el("div", "decision-alert", "Premier employé de cet aéroport."));
  }
  if (!alerts.querySelector(".decision-alert")) {
    alerts.append(el("p", "muted", "Aucune alerte particulière."));
  }
  content.append(alerts);

  if (request.statut === "en_attente") {
    const actions = el("div", "detail-actions");
    const accept = el("button", "button button-primary", "Accepter");
    accept.type = "button";
    accept.disabled = Boolean(request.mail_deja_utilise);
    accept.addEventListener("click", () => openAcceptDialog(request));
    const refuse = el("button", "button button-danger", "Refuser");
    refuse.type = "button";
    refuse.addEventListener("click", () => openRefuseDialog(request));
    actions.append(refuse, accept);
    content.append(actions);
  }

  shell.append(header, content);
}

function openModal(titleText, bodyNode, confirmText, confirmAction, tone = "primary") {
  const dialog = el("dialog", "modal");
  const title = el("h2", "", titleText);
  const form = el("form", "modal-form");
  form.method = "dialog";
  form.append(title, bodyNode);
  const footer = el("div", "modal-actions");
  const cancel = el("button", "button button-secondary", "Annuler");
  cancel.type = "button";
  cancel.addEventListener("click", () => dialog.close());
  const confirm = el("button", `button button-${tone}`, confirmText);
  confirm.type = "button";
  confirm.addEventListener("click", async () => {
    confirm.disabled = true;
    cancel.disabled = true;
    await confirmAction(confirm);
  });
  footer.append(cancel, confirm);
  form.append(footer);
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  return { dialog, confirm };
}

function openAcceptDialog(request) {
  const body = el("div", "modal-body");
  const name = `${request.prenom || ""} ${request.nom}`.trim();
  const target = request.type === "compagnie"
    ? request.nom_compagnie
    : `${request.iata_aeroport} - ${request.aeroport_nom || ""}`;
  body.append(el("p", "", `Créer le compte de ${name} (${target}) ? Il pourra se connecter immédiatement. Cette décision est irréversible.`));

  let companyInput = null;
  if (request.type === "compagnie") {
    const label = el("label", "field");
    label.append(el("span", "field-label", "Nom de compagnie utilisé"));
    companyInput = el("input");
    companyInput.type = "text";
    companyInput.value = request.compagnie_similaire || request.nom_compagnie || "";
    companyInput.minLength = 1;
    companyInput.maxLength = 100;
    label.append(companyInput);
    body.append(label);
  }
  const result = el("p", "modal-result");
  body.append(result);

  openModal("Confirmer l'acceptation", body, "Accepter", async confirm => {
    const original = request.nom_compagnie;
    const payload = {};
    if (companyInput) {
      const value = companyInput.value.trim();
      if (!value) {
        result.textContent = "Le nom de compagnie est obligatoire.";
        confirm.disabled = false;
        return;
      }
      if (value !== (request.compagnie_similaire || original)) payload.nom_compagnie = value;
    }
    try {
      const data = await api(`/admin/demandes/${request.id_demande}/accepter`, {
        method: "POST",
        body: Object.keys(payload).length ? JSON.stringify(payload) : undefined
      });
      const dialog = confirm.closest("dialog");
      dialog.close();
      showOperationSuccess("Compte créé. Un e-mail de confirmation est envoyé au demandeur.", data);
    } catch (error) {
      if (error.status === 0) {
        result.textContent = "Connexion impossible. L'opération peut avoir abouti : rechargez la liste avant de réessayer.";
        confirm.disabled = false;
        const retry = el("button", "button button-secondary", "Recharger la liste");
        retry.type = "button";
        retry.addEventListener("click", () => {
          confirm.closest("dialog").close();
          renderApp();
        });
        body.append(retry);
      } else if (error.status === 409) {
        result.textContent = error.message;
        const refuse = el("button", "button button-danger", "Refuser cette demande");
        refuse.type = "button";
        refuse.addEventListener("click", () => {
          confirm.closest("dialog").close();
          openRefuseDialog(request);
        });
        body.append(refuse);
        confirm.disabled = false;
      } else {
        result.textContent = error.message;
        confirm.disabled = false;
        if (error.status === 400) {
          const refresh = el("button", "button button-secondary", "Rafraîchir la liste");
          refresh.type = "button";
          refresh.addEventListener("click", () => {
            confirm.closest("dialog").close();
            renderApp();
          });
          body.append(refresh);
        }
      }
    }
  }, "primary");
}

function openRefuseDialog(request) {
  const body = el("div", "modal-body");
  body.append(el("p", "decision-warning",
    "Ce texte sera envoyé au demandeur. N'y mettez pas de note interne."));

  const presets = ["Compagnie non reconnue", "Informations insuffisantes", "Aéroport incorrect"];
  const presetRow = el("div", "preset-row");
  presetRow.setAttribute("aria-label", "Motifs prêts à l'emploi");
  for (const preset of presets) {
    const button = el("button", "button button-chip", preset);
    button.type = "button";
    presetRow.append(button);
  }

  const label = el("label", "field");
  label.append(el("span", "field-label", "Motif (facultatif, 500 caractères maximum)"));
  const motif = el("textarea");
  motif.maxLength = 500;
  motif.rows = 4;
  for (const button of presetRow.children) {
    button.addEventListener("click", () => { motif.value = button.textContent; });
  }
  label.append(motif);
  const irreversible = el("p", "muted", "Cette décision est irréversible.");
  const result = el("p", "modal-result");
  body.append(presetRow, label, irreversible, result);

  openModal("Confirmer le refus", body, "Refuser", async confirm => {
    const payload = motif.value.trim() ? { motif: motif.value.trim() } : undefined;
    try {
      await api(`/admin/demandes/${request.id_demande}/refuser`, {
        method: "POST",
        body: payload ? JSON.stringify(payload) : undefined
      });
      confirm.closest("dialog").close();
      showOperationSuccess("Demande refusée.");
    } catch (error) {
      if (error.status === 0) {
        result.textContent = "Connexion impossible. L'opération peut avoir abouti : rechargez la liste avant de réessayer.";
        confirm.disabled = false;
        const retry = el("button", "button button-secondary", "Recharger la liste");
        retry.type = "button";
        retry.addEventListener("click", () => {
          confirm.closest("dialog").close();
          renderApp();
        });
        body.append(retry);
      } else {
        result.textContent = error.message;
        confirm.disabled = false;
        if (error.status === 400) {
          const refresh = el("button", "button button-secondary", "Rafraîchir la liste");
          refresh.type = "button";
          refresh.addEventListener("click", () => {
            confirm.closest("dialog").close();
            renderApp();
          });
          body.append(refresh);
        }
      }
    }
  }, "danger");
}

function showOperationSuccess(message) {
  renderApp();
  window.setTimeout(() => {
    const region = document.querySelector("#request-region");
    if (!region) return;
    const notice = el("div", "success-notice");
    notice.setAttribute("role", "status");
    notice.textContent = message;
    region.prepend(notice);
  }, 0);
}

async function initialize() {
  if (token) await showApplication();
  else renderLogin();
}

initialize();
