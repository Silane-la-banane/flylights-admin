import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";

const outDir = "docs/conception/maquettes";
await mkdir(outDir, { recursive: true });

const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4179"], {
  stdio: "ignore",
  shell: process.platform === "win32"
});
await new Promise(resolve => setTimeout(resolve, 1500));

const browser = await chromium.launch({ headless: true });
for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 }
]) {
  const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
  let loginSuccess = false;
  await page.route("**/admin/**", async route => {
    const url = route.request().url();
    if (url.endsWith("/admin/login")) {
      if (loginSuccess) await route.fulfill({ json: { token: "jeton-fictif" } });
      else await route.fulfill({ status: 401, json: { erreur: "Identifiants incorrects" } });
    } else if (url.endsWith("/admin/me")) {
      await route.fulfill({ json: { mail: "admin@exemple.test" } });
    } else if (url.includes("/admin/demandes/compteurs")) {
      await route.fulfill({ json: { en_attente: 2, acceptee: 1, refusee: 1 } });
    } else if (url.includes("/admin/demandes?")) {
      await route.fulfill({ json: [{
        id_demande: "1", nom: "Martin", prenom: "Alice", mail: "alice@exemple.test",
        type: "compagnie", nom_compagnie: "Air Exemple", statut: "en_attente",
        date_demande: "2027-01-01T10:00:00Z"
      }] });
    } else {
      await route.fulfill({ json: {} });
    }
  });

  await page.goto("http://127.0.0.1:4179/");
  await page.screenshot({ path: `${outDir}/${viewport.name}-connexion.png`, fullPage: true });

  await page.fill('input[name="mail"]', "admin@exemple.test");
  await page.fill('input[name="mot_de_passe"]', "fictif");
  await page.click('button[type="submit"]');
  await page.waitForSelector(".alert-error");
  await page.screenshot({ path: `${outDir}/${viewport.name}-erreur-connexion.png`, fullPage: true });
  loginSuccess = true;
  await page.click('button[type="submit"]');
  await page.waitForSelector(".request-region");
  await page.screenshot({ path: `${outDir}/${viewport.name}-liste.png`, fullPage: true });

  await page.click(".request-row");
  await page.screenshot({ path: `${outDir}/${viewport.name}-detail.png`, fullPage: true });
  await page.click('button:has-text("Accepter")');
  await page.screenshot({ path: `${outDir}/${viewport.name}-acceptation.png`, fullPage: true });
  await page.locator("dialog button").filter({ hasText: "Accepter" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${viewport.name}-succes.png`, fullPage: true });
  await page.click(".request-row");
  await page.waitForSelector(".detail-content");
  await page.click('button:has-text("Refuser")');
  await page.screenshot({ path: `${outDir}/${viewport.name}-refus.png`, fullPage: true });

  await page.close();
}

await browser.close();
server.kill();
