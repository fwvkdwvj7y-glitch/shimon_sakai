// Encrypts files for the private forms page (/forms/). Needs assets/forms/key.json, not the password.
// Usage: node scripts/add-form.mjs "category" file [file ...]
import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { encryptForm, randomFileName } from "../assets/js/forms-vault.js";

const [category, ...files] = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node scripts/add-form.mjs "category" file [file ...]');
  process.exit(1);
}
const folder = new URL("../assets/forms/", import.meta.url);
const vault = JSON.parse(await readFile(new URL("key.json", folder), "utf8"));
for (const file of files) {
  const meta = { name: basename(file).normalize("NFC"), category, added: new Date().toLocaleDateString("sv-SE") };
  const name = randomFileName();
  await writeFile(new URL(name, folder), await encryptForm(vault, meta, await readFile(file)));
  console.log(`${file} -> assets/forms/${name}`);
}
