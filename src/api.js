import { clearToken, getToken } from "./session.js";

let baseUrl = "";
let expiredHandler = null;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function configureApi(url, onExpired) {
  baseUrl = url.replace(/\/$/, "");
  expiredHandler = onExpired;
}

export async function api(path, options = {}) {
  const headers = { "Accept": "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers });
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
      clearToken();
      if (expiredHandler) window.setTimeout(expiredHandler, 0);
      throw new ApiError(401, "Votre session a expiré, reconnectez-vous");
    }
    if (response.status === 500) throw new ApiError(500, "Erreur serveur, réessayez");
    throw new ApiError(response.status, data?.erreur || "Une erreur est survenue");
  }
  return data;
}
