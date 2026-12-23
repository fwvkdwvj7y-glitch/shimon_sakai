/* Encryption for the downloads on the Tools page (/tools/). Used by the page and by scripts/add-tool.mjs.
 *
 * Everything in assets/tools/ is public, so it only ever holds encrypted files:
 *   *.enc    magic | salt | iv | contents (PBKDF2 + AES-GCM), one password per file
 */
import { ITERATIONS, IV_BYTES, gcm, passwordKey, random } from "./forms-vault.js";

const MAGIC = new TextEncoder().encode("TOOL1");
const SALT_BYTES = 16;

export async function encryptTool(password, contents) {
  const salt = random(SALT_BYTES);
  const iv = random(IV_BYTES);
  const key = await passwordKey(password, salt, ITERATIONS, "encrypt");
  const data = new Uint8Array(await crypto.subtle.encrypt(gcm(iv, "tool"), key, contents));
  const out = new Uint8Array(MAGIC.length + SALT_BYTES + IV_BYTES + data.length);
  let at = 0;
  for (const part of [MAGIC, salt, iv, data]) { out.set(part, at); at += part.length; }
  return out;
}

/* Rejects with an OperationError when the password is wrong */
export async function decryptTool(password, bytes) {
  if (MAGIC.some((b, i) => bytes[i] !== b)) throw new Error("not an encrypted tool");
  let at = MAGIC.length;
  const salt = bytes.subarray(at, (at += SALT_BYTES));
  const iv = bytes.subarray(at, (at += IV_BYTES));
  const key = await passwordKey(password, salt, ITERATIONS, "decrypt");
  return crypto.subtle.decrypt(gcm(iv, "tool"), key, bytes.subarray(at));
}
