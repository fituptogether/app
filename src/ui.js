import { EMOJI, UI } from "./icons.js";
import mascot from "./mascote.webp";
export { mascot };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const num = (n, d = 0) => Number(n || 0).toLocaleString("pt-PT", { maximumFractionDigits: d, useGrouping: "always" });
let ids = 0;
/** Ícone de cor. Os gradientes internos ganham ids únicos para não chocarem entre si. */
export const em = (k, s = 28) => {
  const n = ++ids;
  const b = (EMOJI[k] || "").replace(/id="([^"]+)"/g, `id="$1_${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1_${n})`);
  return `<svg class="em" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
};
export const ic = (k, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 256 256" aria-hidden="true">${UI[k] || ""}</svg>`;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const root = () => $("#app");
export const COLORS = ["#12b85a", "#1f8fff", "#ff8a1f", "#e8508b", "#7a5cff", "#0e8f8a"];
export const avatar = (p, s = 44) => {
  const n = p?.name || p?.username || "?";
  return `<span class="av" style="--s:${s}px;--c:${COLORS.includes(p?.color) ? p.color : COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]}">${esc(n.trim()[0]?.toUpperCase())}</span>`;
};
export function toast(msg, kind = "") {
  $(".toast")?.remove();
  const t = document.createElement("div");
  t.className = `toast ${kind}`; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.classList.add("out"), 3200);
  setTimeout(() => t.remove(), 3600);
}
/** Folha que sobe de baixo. Devolve { el, close }. */
export function sheet(html, { full = false, label = "Janela", cls = "", onClose } = {}) {
  const back = document.activeElement, d = document.createElement("dialog");
  d.className = `sheet ${full ? "full" : ""} ${cls}`; d.setAttribute("aria-label", label);
  d.innerHTML = `<div class="sheet-in">${full ? "" : '<i class="grab"></i>'}${html}</div>`;
  document.body.append(d);
  // O foco vai para a janela e não para o primeiro campo: no telemóvel, isso puxava a janela
  // para o sítio a meio da animação e abria logo o teclado. No computador o campo fica pronto a escrever.
  d.tabIndex = -1; d.autofocus = true;
  d.showModal(); d.focus({ preventScroll: true }); d.scrollTop = 0;
  if (!full && matchMedia("(pointer:fine)").matches) $("input:not([type=radio],[type=checkbox])", d)?.focus({ preventScroll: true });
  let done = false;
  const close = () => {
    if (done) return; done = true; onClose?.();
    d.classList.add("closing");
    setTimeout(() => { d.close(); d.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); }, 190);
  };
  d.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) close(); });
  return { el: d, close };
}
export const ask = (title, text, yes, danger = true) => new Promise((ok) => {
  let v = false;
  const s = sheet(`<h2>${esc(title)}</h2><p class="soft">${esc(text)}</p><button class="btn ${danger ? "danger" : ""}" data-yes>${esc(yes)}</button><button class="btn ghost" data-close>Cancelar</button>`, { label: title, onClose: () => ok(v) });
  $("[data-yes]", s.el).onclick = () => { v = true; s.close(); };
});
export const busy = async (btn, fn) => {
  if (btn.disabled) return;
  btn.disabled = true; btn.classList.add("busy");
  try { return await fn(); }
  catch (e) { console.error(e); toast(message(e), "bad"); }
  finally { btn.disabled = false; btn.classList.remove("busy"); }
};
export function message(e) {
  if (e?.friendly) return e.friendly;
  const c = e?.code || "";
  return ({
    "auth/invalid-credential": "Email ou palavra-passe errados.", "auth/wrong-password": "Email ou palavra-passe errados.",
    "auth/user-not-found": "Email ou palavra-passe errados.", "auth/email-already-in-use": "Já existe uma conta com este email. Entra em vez de criar.",
    "auth/weak-password": "A palavra-passe precisa de pelo menos 8 letras ou números.", "auth/invalid-email": "Esse email não parece certo.",
    "auth/too-many-requests": "Muitas tentativas seguidas. Espera uns minutos e tenta de novo.", "auth/network-request-failed": "Sem ligação à internet.",
    "auth/unauthorized-domain": "Este endereço ainda não está autorizado no Firebase para entrar com o Google.",
    "auth/operation-not-allowed": "Esta forma de entrar ainda não está ligada no Firebase.",
    "auth/requires-recent-login": "Por segurança, sai da conta, entra outra vez e repete.",
    "permission-denied": "O Firebase recusou o pedido. As regras da base de dados precisam de ser atualizadas.",
    unavailable: "Sem ligação à internet. Tenta outra vez daqui a pouco.",
  })[c] || "Não deu para concluir. Tenta outra vez.";
}
export const oops = (friendly) => Object.assign(new Error(friendly), { friendly });
export const ring = (pct, size, w, color, track, inner = "", extra = 0, extraColor = "") => {
  const r = (size - w) / 2, c = 2 * Math.PI * r, a = Math.min(1, Math.max(0, pct)), b = Math.min(1 - a, Math.max(0, extra));
  const arc = (v, col, off) => v > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${v * c} ${c}" stroke-dashoffset="${-off * c}"/>` : "";
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${w}"/>${arc(b, extraColor, a)}${arc(a, color, 0)}</svg><div>${inner}</div></div>`;
};
export const bar = (pct, color, label) => `<span class="bar" role="img" aria-label="${esc(label)}"><i style="width:${Math.min(100, Math.max(0, pct * 100))}%;background:${color}"></i></span>`;
export const top = (title, right = "") => `<header class="top"><button class="rb" data-close aria-label="Voltar">${ic("back")}</button><h2>${title}</h2><span class="top-r">${right}</span></header>`;
export const fields = (form) => Object.fromEntries(new FormData(form));
