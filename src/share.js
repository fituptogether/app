// Cartões para partilhar. A imagem é feita no telemóvel e só sai dele se a pessoa a partilhar.
import { $, $$, esc, sheet, top, ic, toast, mascot, busy, oops } from "./ui.js";
import { medal } from "./medals.js";
import { S, mem } from "./state.js";
const W = 1080, H = 1350, BG = { verde: ["#17a35c", "#04251a"], agua: ["#58b8ff", "#12327e"], fogo: ["#ff9a4a", "#7a1430"], roxo: ["#a883ff", "#2a1164"], lima: ["#d9fb82", "#84cf3a"], sem: null };
const NAMES = { verde: "Verde", agua: "Água", fogo: "Fogo", roxo: "Roxo", lima: "Lima", sem: "Transparente" };
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const svg = (s) => img(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`);
function lines(c, text, max) { const out = []; let l = ""; for (const w of text.split(" ")) { const t = l ? `${l} ${w}` : w; if (l && c.measureText(t).width > max) { out.push(l); l = w; } else l = t; } return [...out, l]; }
async function paint(cv, it, bg, photo) {
  await Promise.all([900, 800].map((w) => document.fonts.load(`${w} 60px "Nunito Variable"`)));
  const c = cv.getContext("2d"), font = (w, s) => { c.font = `${w} ${s}px "Nunito Variable", sans-serif`; };
  const [m, icon] = await Promise.all([img(mascot), svg(medal(it.kind, it.level || 1, 600))]);
  c.clearRect(0, 0, W, H);
  const dark = bg === "lima" && !photo, ink = dark ? "#0c1f16" : "#fff", soft = dark ? "rgba(12,31,22,.75)" : "rgba(255,255,255,.86)";
  if (photo) { const k = Math.max(W / photo.width, H / photo.height), w = photo.width * k, h = photo.height * k; c.drawImage(photo, (W - w) / 2, (H - h) / 2, w, h); const g = c.createLinearGradient(0, 0, 0, H); [[0, 0.5], [0.22, 0.05], [0.45, 0.15], [1, 0.88]].forEach(([p, a]) => g.addColorStop(p, `rgba(4,20,14,${a})`)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  else if (BG[bg]) { const g = c.createLinearGradient(0, 0, W * 0.7, H); g.addColorStop(0, BG[bg][0]); g.addColorStop(1, BG[bg][1]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.07)"; [[930, 250, 330], [90, 1180, 420]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }); }
  else { c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 22; }
  c.textBaseline = "alphabetic"; c.fillStyle = ink; c.textAlign = "left";
  c.drawImage(m, 64, 58, 92, 91); font(900, 50); c.fillText("FitUpTogether", 172, 122);
  const left = !!photo, x = left ? 72 : W / 2; c.textAlign = left ? "left" : "center";
  if (left) c.drawImage(icon, 56, 570, 230, 230); else c.drawImage(icon, W / 2 - 215, 215, 430, 430);
  let y = left ? 1010 : 880; font(900, 250); c.letterSpacing = "-10px"; let size = 250; while (c.measureText(it.big).width > W - 140) font(900, (size -= 10)); c.fillText(it.big, x, y); c.letterSpacing = "0px";
  font(900, 68); y += 88; for (const l of lines(c, it.l1, W - 150)) { c.fillText(l, x, y); y += 76; }
  font(800, 40); c.fillStyle = soft; y += 2; for (const l of lines(c, it.l2, W - 170).slice(0, 3)) { c.fillText(l, x, y); y += 52; }
  font(800, 38); c.fillText(`@${S.me.username}`, x, H - 62); c.shadowBlur = 0;
}
export function openShare(items, at = 0) {
  if (!items.length) return toast("Ainda não há nada para partilhar. Começa por registar algo hoje.");
  let i = Math.max(0, at), bg = mem.get("card", "verde"), photo = null, turn = 0;
  const s = sheet(`${top("Partilhar")}<div class="chips scroll" data-w="i">${items.map((x, n) => `<button data-i="${n}" aria-pressed="${n === i}">${esc(x.name)}</button>`).join("")}</div><div class="cardbox"><canvas width="${W}" height="${H}" role="img" aria-label="Pré-visualização do cartão"></canvas></div>
    <div class="bgs">${Object.entries(BG).map(([k, v]) => `<button data-bg="${k}" aria-label="Fundo ${NAMES[k]}" aria-pressed="${k === bg}" style="${v ? `background:linear-gradient(135deg,${v})` : ""}" class="${v ? "" : "chk-bg"}"></button>`).join("")}<label class="ph-b" aria-label="Usar uma foto minha">${ic("image", 22)}<input type="file" accept="image/*"></label></div>
    <button class="btn" data-go>${ic("share", 20)} Partilhar</button><button class="btn pale" data-save>${ic("download", 20)} Guardar imagem</button><p class="fine">A tua foto não é enviada para lado nenhum. Só sai daqui se a partilhares.</p>`, { full: true, label: "Partilhar" });
  const cv = $("canvas", s.el), draw = () => { const t = ++turn; const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; return paint(tmp, items[i], bg, photo).then(() => { if (t !== turn) return; const c = cv.getContext("2d"); c.clearRect(0, 0, W, H); c.drawImage(tmp, 0, 0); cv.classList.toggle("clear", bg === "sem" && !photo); cv.setAttribute("aria-label", `Cartão: ${items[i].big} ${items[i].l1}`); }); };
  draw();
  const file = async () => { await draw(); const b = await new Promise((r) => cv.toBlob(r, bg === "sem" && !photo ? "image/png" : "image/jpeg", 0.93)); return new File([b], `fituptogether-${items[i].kind}.${b.type === "image/png" ? "png" : "jpg"}`, { type: b.type }); };
  const save = (f) => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Imagem guardada"); };
  s.el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i) { i = +b.dataset.i; $$("[data-i]", s.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); }
    if (b.dataset.bg) { bg = b.dataset.bg; photo = null; mem.set("card", bg); $$("[data-bg]", s.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); }
    if ("save" in b.dataset) busy(b, async () => save(await file()));
    if ("go" in b.dataset) busy(b, async () => { const f = await file(); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${items[i].big} ${items[i].l1}` }); } catch (x) { if (x.name !== "AbortError") throw x; } } else save(f); }); });
  $("input[type=file]", s.el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { photo = await createImageBitmap(f, { imageOrientation: "from-image" }); $$("[data-bg]", s.el).forEach((x) => x.setAttribute("aria-pressed", false)); draw(); } catch { toast(oops("Não conseguimos abrir essa foto.").friendly, "bad"); } };
}
