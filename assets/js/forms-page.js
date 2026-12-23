/* The private forms page (/forms/). The password and the decrypted files stay in this tab's memory. */
import { createVault, unlockVault, encryptForm, openForm, suggestPassword, randomFileName } from "./forms-vault.js";

const LOCK_AFTER_MS = 30 * 60 * 1000;
const root = document.getElementById("forms");
const $ = (selector) => root.querySelector(selector);
const status = $(".forms__status");
const setup = $(".forms__setup");
const login = $(".forms__login");
const open = $(".forms__open");
const say = (text) => { status.textContent = text; };

function download(contents, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contents], { type: "application/octet-stream" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

async function fetchOk(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/* Runs a form's action once at a time, showing `failed` if it throws */
function onSubmit(form, failed, action) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await action();
    } catch (error) {
      console.error(error);
      say(failed);
    } finally {
      button.disabled = false;
    }
  });
}

function showForms(forms) {
  const list = $(".forms__list");
  list.replaceChildren();
  const byCategory = new Map();
  for (const form of forms) {
    const category = form.meta.category || "その他";
    if (!byCategory.has(category)) byCategory.set(category, []);
    byCategory.get(category).push(form);
  }
  const ja = (a, b) => a.localeCompare(b, "ja", { numeric: true });
  for (const category of [...byCategory.keys()].sort(ja)) {
    const heading = document.createElement("h2");
    heading.textContent = category;
    const ul = document.createElement("ul");
    for (const form of byCategory.get(category).sort((a, b) => ja(a.meta.name, b.meta.name))) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = form.meta.name;
      button.addEventListener("click", async () => {
        try {
          download(await form.contents(), form.meta.name);
        } catch (error) {
          console.error(error);
          say(`「${form.meta.name}」を開けませんでした。ファイルが壊れている可能性があります。`);
        }
      });
      const date = document.createElement("span");
      date.textContent = `${form.meta.added} 追加`;
      li.append(button, date);
      ul.append(li);
    }
    list.append(heading, ul);
  }
  $("#forms-categories").replaceChildren(...[...byCategory.keys()].map((c) => new Option(c, c)));
}

async function loadForms(privateKey) {
  const urls = [...root.querySelectorAll(".forms__files li")].map((li) => li.textContent.trim());
  const results = await Promise.allSettled(urls.map(async (url) =>
    openForm(privateKey, new Uint8Array(await (await fetchOk(url)).arrayBuffer()))));
  const failed = results.filter((r) => r.status === "rejected");
  failed.forEach((r) => console.error(r.reason));
  showForms(results.filter((r) => r.status === "fulfilled").map((r) => r.value));
  if (failed.length) say(`${failed.length}件の書式を開けませんでした。`);
  else say(urls.length ? "" : "書式はまだありません。");
}

if (!window.crypto || !crypto.subtle) {
  say("このブラウザでは使えません。https:// のアドレスで開いてください。");
} else if (window.top !== window) {
  // Another site could show this page in a frame to trick someone into typing the password
  say("このページは、ほかのサイトの中では使えません。直接開いてください。");
} else if (setup) {
  setup.hidden = false;
  $("#forms-new").value = suggestPassword();
  onSubmit(setup, "鍵ファイルを作れませんでした。パスワードは16文字以上にしてください。", async () => {
    say("作成中です…");
    const vault = await createVault($("#forms-new").value);
    download(JSON.stringify(vault, null, 2) + "\n", "key.json");
    say("key.json を保存しました。これを assets/forms/ に入れると、ログインできるようになります。");
  });
} else {
  let vault;
  let lockAt = Infinity;
  login.hidden = false;

  onSubmit(login, "読み込めませんでした。時間をおいてもう一度試してください。", async () => {
    say("確認中です…");
    vault = await (await fetchOk(root.dataset.vault)).json();
    let privateKey;
    try {
      privateKey = await unlockVault(vault, $("#forms-password").value);
    } catch (error) {
      if (error.name !== "OperationError") throw error;
      say("パスワードが違います。");
      return;
    }
    $("#forms-password").value = "";
    say("書式を読み込んでいます…");
    await loadForms(privateKey);
    login.hidden = true;
    open.hidden = false;
    lockAt = Date.now() + LOCK_AFTER_MS;
  });

  // Reloading drops the key and every decrypted name from memory. The clock is checked, rather than
  // one long timer set, because timers stop while the computer sleeps or the page is in the back cache.
  const lockIfDue = () => { if (Date.now() >= lockAt) location.reload(); };
  setInterval(lockIfDue, 10000);
  document.addEventListener("visibilitychange", lockIfDue);
  window.addEventListener("pageshow", lockIfDue);

  onSubmit($(".forms__add form"), "暗号化できませんでした。", async () => {
    const files = [...$("#forms-files").files];
    for (const file of files) {
      const meta = {
        name: file.name.normalize("NFC"),
        category: $("#forms-category").value.trim(),
        added: new Date().toLocaleDateString("sv-SE"),
      };
      download(await encryptForm(vault, meta, await file.arrayBuffer()), randomFileName());
    }
    say(`${files.length}件を暗号化して保存しました。`);
    $(".forms__add form").reset();
  });

  $(".forms__logout").addEventListener("click", () => location.reload());
}
