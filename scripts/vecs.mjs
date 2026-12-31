// Prepara os vetores dos alimentos para o reconhecimento por foto. Corre ao publicar; se falhar, a app funciona na mesma sem isso.
import { writeFile } from "node:fs/promises";
import { PHOTO } from "../src/photo.js";
try {
  const { AutoTokenizer, CLIPTextModelWithProjection } = await import("@huggingface/transformers");
  const id = "Xenova/mobileclip_s0", tok = await AutoTokenizer.from_pretrained(id), net = await CLIPTextModelWithProjection.from_pretrained(id, { dtype: "fp32" });
  const names = Object.keys(PHOTO), out = []; let dim = 0;
  const ways = [(x) => `a photo of ${x}, a type of food.`, (x) => `a close-up photo of ${x} on a plate.`, (x) => `${x}`];
  for (const n of names) {
    const texts = n.startsWith("#") ? [PHOTO[n], `a photo of ${PHOTO[n]}`] : ways.map((w) => w(PHOTO[n]));
    const { text_embeds } = await net(tok(texts, { padding: "max_length", truncation: true })), rows = text_embeds.normalize().tolist();
    dim = rows[0].length; const v = rows[0].map((_, d) => rows.reduce((a, r) => a + r[d], 0)), mx = Math.max(...v.map(Math.abs));
    out.push(...v.map((x) => Math.round((x / mx) * 127)));
  }
  await writeFile(new URL("../public/food-vec.json", import.meta.url), JSON.stringify({ dim, names, b64: Buffer.from(Int8Array.from(out).buffer).toString("base64") }));
  console.log("Reconhecimento por foto pronto:", names.length, "alimentos");
} catch (e) { console.warn("Sem reconhecimento por foto nesta versão:", e.message); }
