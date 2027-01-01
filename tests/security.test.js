import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function jsFiles(directory) {
  return readdirSync(directory).flatMap(name => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? jsFiles(path) : (path.endsWith(".js") ? [path] : []);
  });
}

describe("sécurité statique", () => {
  it("interdit les primitives dangereuses dans src", () => {
    for (const file of jsFiles("src")) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/innerHTML|eval\(|localStorage|document\.write/i);
    }
  });
});
