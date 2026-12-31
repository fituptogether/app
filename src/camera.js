// Câmara: lê códigos de barras e QR de produtos, e tenta reconhecer o prato numa foto.
import { $, esc, sheet, ic, toast, num } from "./ui.js";
import { productCode } from "./code.js";
import { FOODS, byBarcode } from "./foods.js";
let reader;
async function codes(src) {
  reader ||= (async () => {
    const [{ BarcodeDetector, prepareZXingModule }, { default: wasm }] = await Promise.all([import("barcode-detector/ponyfill"), import("zxing-wasm/reader/zxing_reader.wasm?url")]);
    prepareZXingModule({ overrides: { locateFile: () => new URL(wasm, location.href).href } });
    return new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code"] });
  })().catch((e) => { reader = null; throw e; });
  return (await reader).detect(src);
}
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1", MODEL = "Xenova/mobileclip_s0";
let brain;
/** O reconhecimento corre no próprio telemóvel: a foto nunca é enviada. */
const wake = (say) => (brain ||= (async () => {
  const [v, T] = await Promise.all([fetch("./food-vec.json").then((r) => { if (!r.ok) throw new Error("vec"); return r.json(); }), import(/* @vite-ignore */ LIB)]);
  const raw = Uint8Array.from(atob(v.b64), (c) => c.charCodeAt(0)), vec = new Int8Array(raw.buffer), opt = { dtype: "fp32", progress_callback: (p) => { if (p.status === "progress" && p.total > 1e6) say(`A preparar pela primeira vez: ${Math.round((p.loaded / p.total) * 100)}%`); } };
  const [proc, net] = await Promise.all([T.AutoProcessor.from_pretrained(MODEL), T.CLIPVisionModelWithProjection.from_pretrained(MODEL, opt)]);
  return { v, vec, T, proc, net };
})().catch((e) => { brain = null; throw e; }));
export async function recognise(canvas, say = () => {}) {
  const { v, vec, T, proc, net } = await wake(say); say("A olhar para o prato…");
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9)), im = await T.RawImage.fromBlob(blob), { image_embeds } = await net(await proc(im)), e = image_embeds.normalize().tolist()[0];
  const score = v.names.map((name, i) => { let s = 0, q = 0; for (let d = 0; d < v.dim; d++) { const x = vec[i * v.dim + d]; s += x * e[d]; q += x * x; } return { name, s: (s / Math.sqrt(q)) * 100 }; }), mx = Math.max(...score.map((x) => x.s)), z = score.reduce((a, x) => a + Math.exp(x.s - mx), 0);
  return score.map((x) => ({ ...x, p: Math.exp(x.s - mx) / z })).sort((a, b) => b.p - a.p);
}
export function openCamera({ onFood, onManual }) {
  let live = true, stream, stop = () => {};
  const s = sheet(`<h2>Câmara</h2><div class="cam"><video playsinline muted></video><i></i><p>A abrir a câmara…</p></div><p class="soft ctx">Aponta ao código de barras ou ao QR do produto. Para um prato, tira uma foto.</p>
    <div class="shoot"><label class="rb" aria-label="Escolher foto da galeria">${ic("image", 22)}<input type="file" accept="image/*"></label><button class="shutter" aria-label="Tirar foto ao prato"></button><span></span></div><div class="guess"></div>
    <form class="inline"><input name="code" inputmode="numeric" placeholder="Ou escreve o código" aria-label="Código de barras"><button class="btn sm">Procurar</button></form>`, { label: "Câmara", onClose: () => { live = false; stop(); } });
  const v = $("video", s.el), msg = $(".cam p", s.el), box = $(".guess", s.el), say = (t) => { msg.hidden = !t; msg.textContent = t || ""; };
  stop = () => stream?.getTracks().forEach((x) => x.stop());
  let paused = false;
  const got = async (raw) => {
    const code = productCode(raw); paused = true;
    if (!code) { say("Este QR não traz o produto. Aponta ao código de barras."); return setTimeout(() => { paused = false; if (live) say(""); }, 2600); }
    say("A procurar o produto…"); navigator.vibrate?.(40);
    try { const f = await byBarcode(code); if (!f) throw 0; s.close(); onFood(f); }
    catch { say("Esse produto ainda não está na lista. Podes criá-lo à mão."); box.innerHTML = '<button class="btn pale" data-man>Criar alimento à mão</button>'; $("[data-man]", box).onclick = () => { s.close(); onManual(); }; setTimeout(() => { paused = false; }, 2500); }
  };
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); const c = e.target.code.value.replace(/\D/g, ""); c.length >= 8 ? got(c) : toast("O código tem pelo menos 8 números."); };
  const frame = (src, w, h) => { const c = document.createElement("canvas"), k = Math.min(1, 1024 / Math.max(w, h)); c.width = w * k; c.height = h * k; c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); return c; };
  const look = async (c) => {
    paused = true; box.innerHTML = ""; say("A ver a foto…"); $(".cam", s.el).classList.add("still"); c.className = "snap"; $(".snap", s.el)?.remove(); $(".cam", s.el).prepend(c);
    try { const b = await codes(c).catch(() => []); const hit = b.find((x) => productCode(x.rawValue)); if (hit) return got(hit.rawValue);
      const r = await recognise(c, say); if (!live) return; say("");
      const best = r.slice(0, 5).filter((x) => FOODS.some((f) => f.name === x.name) && x.p > 0.04);
      if (r[0].name.startsWith("#") || !best.length) box.innerHTML = '<p class="empty">Não reconhecemos comida nesta foto. Tenta mais perto e com boa luz.</p>';
      else { box.innerHTML = `<h3>É isto?</h3>${best.map((x) => { const f = FOODS.find((y) => y.name === x.name); return `<button class="fr" data-n="${esc(f.name)}"><span><b>${esc(f.name)}</b><small>${num(f.kcal)} kcal por 100 g</small></span>${ic("plus", 18)}</button>`; }).join("")}<p class="fine l">É um palpite. A quantidade és tu que a confirmas a seguir.</p>`; box.onclick = (e) => { const n = e.target.closest("[data-n]")?.dataset.n; if (n) { s.close(); onFood(FOODS.find((f) => f.name === n)); } }; }
    } catch (e) { console.error(e); if (live) { say(""); box.innerHTML = '<p class="empty">Não deu para reconhecer a foto agora. Procura o alimento pelo nome.</p>'; } }
    box.insertAdjacentHTML("beforeend", '<button class="btn pale" data-again>Tirar outra foto</button>'); $("[data-again]", box).onclick = () => { $(".snap", s.el)?.remove(); $(".cam", s.el).classList.remove("still"); box.innerHTML = ""; say(stream ? "" : "Escolhe uma foto da galeria."); paused = false; };
  };
  $(".shutter", s.el).onclick = () => v.videoWidth ? look(frame(v, v.videoWidth, v.videoHeight)) : toast("A câmara ainda não está pronta.");
  $("input[type=file]", s.el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: "from-image" }); look(frame(b, b.width, b.height)); } catch { toast("Não conseguimos abrir essa foto.", "bad"); } e.target.value = ""; };
  (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } }); if (!live) return stop(); v.srcObject = stream; await v.play(); say(""); }
    catch { return say("Sem acesso à câmara. Autoriza-a no browser, escolhe uma foto ou escreve o código."); }
    while (live) { if (!paused && v.videoWidth) { const r = await codes(v).catch(() => []); if (r[0] && live && !paused) await got(r[0].rawValue); } await new Promise((r) => setTimeout(r, 220)); }
  })();
}
