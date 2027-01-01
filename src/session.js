const TOKEN_KEY = "flylights_admin_token";

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(value) {
  if (value) sessionStorage.setItem(TOKEN_KEY, value);
  else clearToken();
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}
