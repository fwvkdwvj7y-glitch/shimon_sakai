/* Encryption for the private forms page (/forms/). Used by the page and by scripts/add-form.mjs;
 * tools-vault.js shares its helpers.
 *
 * Everything in assets/forms/ is public, so it only ever holds encrypted data:
 *   key.json  RSA-OAEP key pair; the private half is encrypted with the password (PBKDF2 + AES-GCM)
 *   *.form    one file each: magic | wrapped AES key | iv | length | name and category | iv | contents
 * Adding a file needs only the public half of the key; reading one needs the password.
 */
const MAGIC = new TextEncoder().encode("FORM1");
const RSA = { name: "RSA-OAEP", hash: "SHA-256" };
const RSA_BITS = 3072;
export const ITERATIONS = 1000000;
export const IV_BYTES = 12;
export const MIN_PASSWORD_LENGTH = 16;

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });
export const random = (n) => crypto.getRandomValues(new Uint8Array(n));

function toBase64(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
}
const fromBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const gcm = (iv, label) => ({ name: "AES-GCM", iv, additionalData: enc.encode(label) });

export async function passwordKey(password, salt, iterations, usage) {
  // NFKC so that full-width characters typed with a Japanese IME still match
  const base = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base,
    { name: "AES-GCM", length: 256 }, false, [usage]);
}

/* 24 characters from a 32-letter alphabet without look-alikes: 120 bits */
export function suggestPassword() {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const chars = Array.from(random(24), (b) => alphabet[b % 32]).join("");
  return chars.match(/.{6}/g).join("-");
}

export async function createVault(password) {
  if (password.normalize("NFKC").length < MIN_PASSWORD_LENGTH) throw new Error("password too short");
  const pair = await crypto.subtle.generateKey(
    { ...RSA, modulusLength: RSA_BITS, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const salt = random(16);
  const iv = random(IV_BYTES);
  const key = await passwordKey(password, salt, ITERATIONS, "encrypt");
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return {
    version: 1,
    publicKey: toBase64(await crypto.subtle.exportKey("spki", pair.publicKey)),
    iterations: ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    privateKey: toBase64(await crypto.subtle.encrypt(gcm(iv, "private-key"), key, pkcs8)),
  };
}

/* Rejects with an OperationError when the password is wrong */
export async function unlockVault(vault, password) {
  const key = await passwordKey(password, fromBase64(vault.salt), vault.iterations, "decrypt");
  const pkcs8 = await crypto.subtle.decrypt(gcm(fromBase64(vault.iv), "private-key"), key, fromBase64(vault.privateKey));
  return crypto.subtle.importKey("pkcs8", pkcs8, RSA, false, ["decrypt"]);
}

export async function encryptForm(vault, meta, contents) {
  const publicKey = await crypto.subtle.importKey("spki", fromBase64(vault.publicKey), RSA, false, ["encrypt"]);
  const raw = random(32);
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const wrapped = new Uint8Array(await crypto.subtle.encrypt(RSA, publicKey, raw));
  const metaIv = random(IV_BYTES);
  const metaData = new Uint8Array(await crypto.subtle.encrypt(gcm(metaIv, "meta"), key, enc.encode(JSON.stringify(meta))));
  const dataIv = random(IV_BYTES);
  const data = new Uint8Array(await crypto.subtle.encrypt(gcm(dataIv, "data"), key, contents));
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, metaData.length);
  const parts = [MAGIC, wrapped, metaIv, length, metaData, dataIv, data];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/* Returns { meta, contents() }; the contents are decrypted only when asked for */
export async function openForm(privateKey, bytes) {
  let at = 0;
  const take = (n) => {
    if (at + n > bytes.length) throw new Error("truncated file");
    return bytes.subarray(at, (at += n));
  };
  if (take(MAGIC.length).some((b, i) => b !== MAGIC[i])) throw new Error("not an encrypted form");
  const raw = await crypto.subtle.decrypt(RSA, privateKey, take(RSA_BITS / 8));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const metaIv = take(IV_BYTES);
  const l = take(4);
  const metaData = take(new DataView(l.buffer, l.byteOffset, 4).getUint32(0));
  const meta = JSON.parse(dec.decode(await crypto.subtle.decrypt(gcm(metaIv, "meta"), key, metaData)));
  const dataIv = take(IV_BYTES);
  const data = bytes.subarray(at);
  return { meta, contents: () => crypto.subtle.decrypt(gcm(dataIv, "data"), key, data) };
}

/* A name that says nothing about the contents */
export const randomFileName = () => Array.from(random(8), (b) => b.toString(16).padStart(2, "0")).join("") + ".form";
