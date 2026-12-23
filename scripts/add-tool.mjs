// Encrypts a tool for the Tools page (/tools/) with a new password and prints the password once.
// Usage: node scripts/add-tool.mjs path/to/tool-1.0.zip
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { suggestPassword } from "../assets/js/forms-vault.js";
import { encryptTool } from "../assets/js/tools-vault.js";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/add-tool.mjs path/to/tool-1.0.zip");
  process.exit(1);
}
const folder = new URL("../assets/tools/", import.meta.url);
const name = basename(file);
const password = suggestPassword();
await mkdir(folder, { recursive: true });
await writeFile(new URL(encodeURIComponent(`${name}.enc`), folder), await encryptTool(password, await readFile(file)));
console.log(`${file} -> assets/tools/${name}.enc\nPassword: ${password}`);
