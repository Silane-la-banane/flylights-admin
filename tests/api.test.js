import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, configureApi } from "../src/api.js";
import { clearToken, setToken } from "../src/session.js";

function response(status, body = "") {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(body)
  };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
  configureApi("https://api.test", null);
});

describe("api", () => {
  it("ajoute Authorization uniquement avec un jeton", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(response(200, "{}"));
    await api("/admin/me");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
    setToken("jeton-fictif");
    await api("/admin/me");
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer jeton-fictif");
  });

  it("efface la session sur 401 hors login", async () => {
    setToken("jeton-fictif");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response(401, "{\"erreur\":\"no\"}"));
    await expect(api("/admin/me")).rejects.toMatchObject({
      status: 401,
      message: "Votre session a expiré, reconnectez-vous"
    });
    expect(sessionStorage.getItem("flylights_admin_token")).toBeNull();
  });

  it("ne transforme pas un 401 de login en expiration", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response(401, "{}"));
    await expect(api("/admin/login")).rejects.toMatchObject({ status: 401 });
    expect(sessionStorage.getItem("flylights_admin_token")).toBeNull();
  });

  it("traduit les erreurs serveur et réseau", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response(500, "html"));
    await expect(api("/admin/me")).rejects.toMatchObject({ message: "Erreur serveur, réessayez" });
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await expect(api("/admin/me")).rejects.toMatchObject({ message: "Connexion impossible" });
  });

  it("tolère une réponse non JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response(200, "<html>"));
    await expect(api("/admin/me")).resolves.toBeNull();
  });

  it("n'écrit jamais le jeton dans localStorage", () => {
    setToken("jeton-fictif");
    clearToken();
    expect(localStorage.getItem("flylights_admin_token")).toBeNull();
  });
});
