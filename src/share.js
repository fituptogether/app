// Cartões para partilhar. A imagem é feita no telemóvel e só sai dele se a pessoa a partilhar.
import { $, $$, esc, sheet, top, ic, toast, mascot, busy, oops } from "./ui.js";
import { medal } from "./medals.js";
import { S, mem } from "./state.js";
// 9:16, o tamanho dos Stories e do TikTok. O conteúdo fica longe das margens que essas apps tapam.
const W = 1080, H = 1920, BG = { verde: ["#17a35c", "#04251a"], agua: ["#58b8ff", "#12327e"], fogo: ["#ff9a4a", "#7a1430"], roxo: ["#a883ff", "#2a1164"], lima: ["#d9fb82", "#84cf3a"] };
const NAMES = { verde: "verde", agua: "azul", fogo: "laranja", roxo: "roxa", lima: "lima" };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Cor escolhida pela pessoa: faz o degradê e diz se o texto tem de ser escuro. */
const shade = (h, k) => `rgb(${rgb(h).map((v) => Math.round(v * k)).join()})`;
const light = (h) => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 165; };
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const svg = (s) => img(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`);
function lines(c, text, max) { const out = []; let l = ""; for (const w of text.split(" ")) { const t = l ? `${l} ${w}` : w; if (l && c.measureText(t).width > max) { out.push(l); l = w; } else l = t; } return [...out, l]; }
async function paint(cv, it, bg, own, photo) {
  await Promise.all([900, 800].map((w) => document.fonts.load(`${w} 60px "Nunito Variable"`)));
  const c = cv.getContext("2d"), font = (w, s) => { c.font = `${w} ${s}px "Nunito Variable", sans-serif`; };
  const [m, icon] = await Promise.all([img(mascot), svg(medal(it.kind, it.level || 1, 600))]);
  const dark = !photo && (bg === "cor" ? light(own) : bg === "lima"), ink = dark ? "#0c1f16" : "#fff", soft = dark ? "rgba(12,31,22,.78)" : "rgba(255,255,255,.9)";
  if (photo) { const k = Math.max(W / photo.width, H / photo.height), w = photo.width * k, h = photo.height * k; c.drawImage(photo, (W - w) / 2, (H - h) / 2, w, h); const g = c.createLinearGradient(0, 0, 0, H); [[0, 0.55], [0.24, 0.1], [0.42, 0.12], [0.72, 0.78], [1, 0.9]].forEach(([p, a]) => g.addColorStop(p, `rgba(4,20,14,${a})`)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  else { const [a, b] = bg === "cor" ? [own, shade(own, light(own) ? 0.78 : 0.42)] : BG[bg], g = c.createLinearGradient(0, 0, W * 0.7, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.07)"; [[960, 330, 380], [70, 1640, 480]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }); }
  c.textBaseline = "alphabetic"; c.fillStyle = ink; font(900, 54);
  const left = !!photo, lw = c.measureText("FitUpTogether").width, lx = left ? 72 : (W - lw - 116) / 2;
  c.textAlign = "left"; c.drawImage(m, lx, 262, 100, 99); c.fillText("FitUpTogether", lx + 116, 331);
  const x = left ? 72 : W / 2; c.textAlign = left ? "left" : "center";
  if (left) c.drawImage(icon, 56, 800, 250, 250); else c.drawImage(icon, W / 2 - 245, 480, 490, 490);
  let y = 1262; font(900, 270); c.letterSpacing = "-10px"; let size = 270; while (c.measureText(it.big).width > W - 140) font(900, (size -= 10)); c.fillText(it.big, x, y); c.letterSpacing = "0px";
  font(900, 70); y += 96; for (const l of lines(c, it.l1, W - 150)) { c.fillText(l, x, y); y += 78; }
  font(800, 42); c.fillStyle = soft; y += 4; for (const l of lines(c, it.l2, W - 170).slice(0, 2)) { c.fillText(l, x, y); y += 54; }
  font(800, 40); c.fillText(`@${S.me.username}`, x, 1610);
}
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), PHONE = IOS || /Android/i.test(navigator.userAgent);
const WEB = { insta: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/upload" };
export function openShare(items, at = 0) {
  if (!items.length) return toast("Ainda não há nada para partilhar. Começa por registar algo hoje.");
  let i = Math.max(0, at), bg = mem.get("card", "verde"), own = mem.get("cardc", "#e8508b"), photo = null, turn = 0, ready;
  if (bg !== "cor" && !BG[bg]) bg = "verde";
  const to = (k, icon, name) => `<button data-to="${k}"><i>${ic(icon, 24)}</i>${name}</button>`;
  const s = sheet(`${top("Partilhar")}<div class="chips scroll">${items.map((x, n) => `<button data-i="${n}" aria-pressed="${n === i}">${esc(x.name)}</button>`).join("")}</div><div class="cardbox"><canvas width="${W}" height="${H}" role="img" aria-label="Pré-visualização da imagem"></canvas></div>
    <div class="bgs" role="group" aria-label="Cor de fundo">${Object.entries(BG).map(([k, v]) => `<button data-bg="${k}" aria-label="Cor ${NAMES[k]}" style="background:linear-gradient(135deg,${v})"></button>`).join("")}<label class="own" data-own><input type="color" value="${own}" aria-label="Escolher outra cor"></label></div>
    <label class="pic">${ic("image", 20)}<span>Pôr uma foto minha no fundo</span><input type="file" accept="image/*" aria-label="Pôr uma foto minha no fundo"></label>
    <div class="tos">${to("insta", "story", "Instagram")}${to("tiktok", "clip", "TikTok")}${to("mais", "share", "Outras")}${to("save", "download", "Guardar")}</div>
    <p class="fine" aria-live="polite">${PHONE ? "Escolhe onde queres publicar." : "No computador a imagem é guardada para a publicares. No telemóvel abre logo as tuas apps."}</p>`, { full: true, label: "Partilhar" });
  const cv = $("canvas", s.el), say = (t) => { $(".fine", s.el).textContent = t; };
  const marks = () => { $$("[data-bg]", s.el).forEach((x) => x.setAttribute("aria-pressed", !photo && x.dataset.bg === bg)); const o = $("[data-own]", s.el); o.style.setProperty("--own", own); o.classList.toggle("on", !photo && bg === "cor"); $(".pic", s.el).classList.toggle("on", !!photo); $(".pic span", s.el).textContent = photo ? "Trocar a foto" : "Pôr uma foto minha no fundo"; };
  // A imagem fica logo pronta: o telemóvel só deixa abrir as apps se for mesmo a seguir ao toque.
  const draw = () => { const t = ++turn, tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; marks();
    ready = paint(tmp, items[i], bg, own, photo).then(async () => { if (t === turn) { cv.getContext("2d").drawImage(tmp, 0, 0); cv.setAttribute("aria-label", `Imagem: ${items[i].big} ${items[i].l1}`); } const b = await new Promise((r) => tmp.toBlob(r, "image/jpeg", 0.93)); return new File([b], `fituptogether-${items[i].kind}.jpg`, { type: "image/jpeg" }); });
    ready.catch(() => {}); return ready; };
  draw();
  const save = (f) => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Imagem guardada"); };
  const send = async (k) => {
    const f = await ready, can = PHONE && navigator.canShare?.({ files: [f] });
    if (k === "save" && !(IOS && can)) { save(f); return say(PHONE ? "Já está no teu telemóvel. Na galeria, vê a pasta Transferências ou Download." : "Imagem guardada no computador."); }
    if (!can && !(k === "mais" && navigator.canShare?.({ files: [f] }))) { save(f); if (!PHONE && WEB[k]) window.open(WEB[k], "_blank", "noopener"); return say(k === "insta" ? "Imagem guardada. Abre o Instagram, cria uma história e escolhe-a." : k === "tiktok" ? "Imagem guardada. Abre o TikTok e escolhe-a." : "Imagem guardada. Já a podes publicar onde quiseres."); }
    say({ insta: "Na lista que abriu, escolhe o Instagram e depois a tua história.", tiktok: "Na lista que abriu, escolhe o TikTok.", save: "Na lista que abriu, escolhe Guardar imagem.", mais: "Escolhe a app na lista." }[k]);
    try { await navigator.share({ files: [f] }); } catch (x) { if (x.name !== "AbortError") { save(f); say("Não deu para abrir as apps, por isso guardámos a imagem."); } }
  };
  s.el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i) { i = +b.dataset.i; $$("[data-i]", s.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); }
    if (b.dataset.bg) { bg = b.dataset.bg; photo = null; mem.set("card", bg); draw(); }
    if (b.dataset.to) busy(b, () => send(b.dataset.to)); });
  const col = $("input[type=color]", s.el), pickOwn = () => { own = col.value; bg = "cor"; photo = null; mem.set("card", bg); mem.set("cardc", own); draw(); };
  col.oninput = pickOwn; col.onclick = () => { if (bg !== "cor" || photo) pickOwn(); };
  $("input[type=file]", s.el).onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { photo = await createImageBitmap(f, { imageOrientation: "from-image" }); draw(); } catch { toast(oops("Não conseguimos abrir essa foto.").friendly, "bad"); } };
}
