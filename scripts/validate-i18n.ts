import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "dojo-i18n-"));
try {
  const inventoryPath = path.join(temp, "inventory.json");
  execFileSync("pnpm", ["exec", "tsx", "scripts/i18n-inventory.ts", inventoryPath], { stdio: "pipe" });
  const { entries } = JSON.parse(fs.readFileSync(inventoryPath, "utf8")) as { entries: string[] };
  const catalog = JSON.parse(fs.readFileSync("src/i18n/catalog.json", "utf8")) as Record<string, string>;
  const missing = entries.filter((source) => !catalog[source]?.trim());
  const broken = entries.filter((source) => {
    if (!catalog[source]?.trim()) return false;
    const target = catalog[source] ?? "";
    const tokens = source.match(/\{\{\d+\}\}|`[^`]+`/g) ?? [];
    return tokens.some((token) => !target.includes(token));
  });
  console.log(`${entries.length} source strings, ${missing.length} missing, ${broken.length} with missing code or placeholders.`);
  for (const source of [...new Set([...missing, ...broken])].slice(0, 30)) {
    console.error(source.slice(0, 160));
  }
  if (missing.length || broken.length) process.exitCode = 1;
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
