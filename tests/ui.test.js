import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, getByRole, getByText, screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";

function mockResponse(status, body = "") {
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
  document.body.innerHTML = '<div id="app"></div>';
  HTMLDialogElement.prototype.showModal ||= function () { this.open = true; };
  HTMLDialogElement.prototype.close ||= function () { this.open = false; this.dispatchEvent(new Event("close")); };
});

describe("interface", () => {
  it("affiche les identifiants incorrects et désactive le bouton pendant l'appel", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise(resolve => {
      window.resolveLogin = () => resolve(mockResponse(401, "{}"));
    }));
    await import("../src/main.js");
    const form = document.querySelector(".login-form");
    const submit = getByRole(form, "button", { name: "Se connecter" });
    await userEvent.setup().click(submit);
    expect(submit.disabled).toBe(true);
    window.resolveLogin();
    await vi.waitFor(() => expect(getByText(document.body, "Identifiants incorrects")).toBeTruthy());
  });

  it("rend une valeur potentiellement injectée comme du texte", async () => {
    const { openAcceptDialog } = await import("../src/main.js");
    openAcceptDialog({
      id_demande: "1",
      prenom: "Test",
      nom: "<img src=x onerror=alert(1)>",
      type: "aeroport",
      iata_aeroport: "PAR",
      aeroport_nom: "Exemple",
      nom_compagnie: ""
    });
    expect(document.body.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(document.querySelector("img")).toBeNull();
  });

  it("exige le nom de compagnie sans appeler l'API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { openAcceptDialog } = await import("../src/main.js");
    openAcceptDialog({
      id_demande: "1",
      prenom: "Test",
      nom: "Demandé",
      type: "compagnie",
      nom_compagnie: ""
    });
    const input = document.querySelector(".modal input");
    input.value = "   ";
    fireEvent.click(getByRole(document.body, "button", { name: "Accepter" }));
    await vi.waitFor(() => expect(document.body.textContent).toContain("Le nom de compagnie est obligatoire."));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("invite à recharger la liste après une coupure réseau à l'acceptation", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const { openAcceptDialog } = await import("../src/main.js");
    openAcceptDialog({
      id_demande: "3",
      prenom: "Test",
      nom: "Demandé",
      type: "aeroport",
      iata_aeroport: "PAR",
      aeroport_nom: "Exemple"
    });
    fireEvent.click(getByRole(document.body, "button", { name: "Accepter" }));
    await vi.waitFor(() => expect(document.body.textContent).toContain("rechargez la liste avant de réessayer"));
  });

  it("envoie le motif choisi lors du refus", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse(200, "{}"));
    const { openRefuseDialog } = await import("../src/main.js");
    openRefuseDialog({ id_demande: "2", prenom: "Test", nom: "Demandé", type: "aeroport" });
    fireEvent.click(getByRole(document.body, "button", { name: "Informations insuffisantes" }));
    fireEvent.click(getByRole(document.body, "button", { name: "Refuser" }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][1].body).toBe("{\"motif\":\"Informations insuffisantes\"}");
  });
});
