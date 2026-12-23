/* Password-protected downloads on the Tools page (/tools/). The password never leaves the browser. */
import { decryptTool } from "./tools-vault.js";

function save(contents, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contents], { type: "application/octet-stream" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

for (const form of document.querySelectorAll(".tool__download")) {
  const button = form.querySelector("button");
  const input = form.querySelector("input");
  const status = form.querySelector("[role=status]");
  let encrypted;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    status.textContent = "確認中です…";
    try {
      if (!encrypted) {
        const response = await fetch(form.dataset.file);
        if (!response.ok) throw new Error(`${form.dataset.file}: ${response.status}`);
        encrypted = new Uint8Array(await response.arrayBuffer());
      }
      save(await decryptTool(input.value.trim(), encrypted), form.dataset.name);
      input.value = "";
      status.textContent = `${form.dataset.name} をダウンロードしました。`;
    } catch (error) {
      if (error.name === "OperationError") {
        status.textContent = "パスワードが違います。";
      } else {
        console.error(error);
        status.textContent = "ダウンロードできませんでした。時間をおいてもう一度試してください。";
      }
    } finally {
      button.disabled = false;
    }
  });
}
