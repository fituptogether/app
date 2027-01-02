// Base de dados de faz de conta, só neste browser. Abre com ?demo=1 para mostrar a app sem criar conta.
import { iso, shift, monday } from "./calc.js";
const KEY = "fut-demo-4";
let D, subs = new Set(), userCb;
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch { /* sem espaço: fica só em memória */ } };
const ping = () => { save(); subs.forEach((f) => f()); };
const uid = () => Math.random().toString(36).slice(2, 12);
const U = "union", R = "remove";
const apply = (old, data, merge) => {
  const out = merge ? { ...old } : {};
  for (const [k, v] of Object.entries(data)) if (k === "items") { out.items = { ...(old?.items || {}) }; for (const [i, x] of Object.entries(v)) if (x?.__ === "gone") delete out.items[i]; else out.items[i] = x; } else out[k] = v?.__ === U ? [...new Set([...(old?.[k] || []), ...v.v])] : v?.__ === R ? (old?.[k] || []).filter((x) => !v.v.includes(x)) : v;
  return out;
};
const rows = (path, o = {}) => {
  let r = Object.entries(D.docs).filter(([k]) => k.startsWith(path + "/") && !k.slice(path.length + 1).includes("/")).map(([k, v]) => ({ id: k.slice(path.length + 1), ...v }));
  for (const [f, op, v] of o.where || []) r = r.filter((d) => op === "==" ? d[f] === v : op === ">=" ? d[f] >= v : op === "array-contains" ? d[f]?.includes(v) : true);
  if (o.order) { const [f, dir] = o.order; r.sort((a, b) => (a[f] > b[f] ? 1 : -1) * (dir === "desc" ? -1 : 1)); }
  return o.limit ? r.slice(0, o.limit) : r;
};
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));

function seed(fresh) {
  const t = iso(), now = Date.now(), docs = {}, me = "eu";
  const people = [["ines", "Inês Rocha", 12], ["tiago", "Tiago Matos", 7], ["marta", "Marta Lopes", 21], ["rui", "Rui Pinto", 3]];
  for (const [id, name, s] of people) { docs[`profiles/${id}`] = { name, username: id, medals: { water: s > 13 ? 3 : s > 6 ? 2 : 1, ex: s > 10 ? 2 : 1, food: s > 13 ? 3 : 1, social: 1 }, streaks: { water: s, ex: Math.max(1, s - 4), food: s }, lastDay: t }; docs[`usernames/${id}`] = { uid: id }; }
  const mk = monday(t);
  const g = (id, name, cat, members, challenge, extra = {}) => { docs[`groups/${id}`] = { name, desc: extra.desc || "", cat, visibility: "public", ownerId: members[0], members, post: "all", challenge, createdAt: now - 9e8, ...extra }; };
  g("g1", "Corrida ao fim do dia", "Corrida", ["ines", me, "tiago", "marta"], { type: "km", goal: 20 }, { desc: "Saímos às 19h, cada um ao seu ritmo.", last: { text: "Hoje deu 5 km certinhos", name: "Inês", at: now - 36e5 } });
  g("g2", "Beber água a sério", "Água", ["marta", "rui"], { type: "water", goal: 7 }, { desc: "Um copo de cada vez." });
  g("g3", "Força para principiantes", "Força", ["tiago", "ines"], { type: "min", goal: 150 }, { desc: "Dúvidas de técnica e planos simples." });
  g("g4", "Marmitas da semana", "Alimentação", ["rui"], { type: "steps", goal: 70000 }, { desc: "Ideias rápidas para almoços." });
  [["ines", "Inês Rocha", 14.2], ["marta", "Marta Lopes", 11], ["tiago", "Tiago Matos", 6.5]].forEach(([u, name, value]) => { docs[`groups/g1/progress/${u}`] = { name, value, week: mk }; });
  [["tiago", "Tiago", "Quem vem hoje?"], ["marta", "Marta", "Eu! Levo água para todos"], ["ines", "Inês", "Hoje deu 5 km certinhos"]].forEach(([u, name, text], i) => { docs[`groups/g1/messages/m${i}`] = { uid: u, name, text, createdAt: now - 72e5 + i * 18e5 }; });
  if (!fresh) {
    Object.assign(docs, {
      [`users/${me}`]: { name: "Afonso Silva", username: "afonso", weight: 74, startWeight: 77, height: 178, birth: 2004, sex: "m", activity: "media", goal: "ganhar", v: 2, talk: { n: 4, day: shift(t, -1) }, metrics: ["water", "ex", "food"], consentAt: now, createdAt: now - 12e8, remind: { on: false, every: 2, until: 21 } },
      [`profiles/${me}`]: { name: "Afonso Silva", username: "afonso", streaks: {}, color: "#12b85a" }, [`usernames/afonso`]: { uid: me },
      [`activations/${me}`]: { key: "FITUPTOGETHER", active: true, plan: "trial", createdAt: now - 864e5, trialEnds: now + 6 * 864e5 },
      "friendships/eu_ines": { uids: ["eu", "ines"], from: "ines", status: "accepted", run: 12, best: 12, runDay: shift(t, -1), days: { eu: shift(t, -1), ines: t }, last: { text: "Bora correr amanhã?", name: "Inês", at: now - 5e6 } },
      "friendships/eu_marta": { uids: ["eu", "marta"], from: "eu", status: "accepted" },
      "friendships/eu_rui": { uids: ["eu", "rui"], from: "rui", status: "pending" },
      "friendships/eu_ines/messages/a": { uid: "ines", name: "Inês", text: "Bora correr amanhã?", createdAt: now - 5e6 },
    });
    let n = 0; const log = (d, o) => { const m = d.slice(0, 7), k = `users/${me}/months/${m}`; (docs[k] ||= { m, items: {} }).items[`l${n++}`] = { date: d, createdAt: now - n * 1000, ...o }; };
    for (let i = 24; i >= 0; i--) {
      const d = shift(t, -i), off = i === 13 || i === 14;
      if (off) continue;
      for (let w = 0; w < (i ? 6 + (i % 4) : 5); w++) log(d, { type: "water", ml: 250 });
      log(d, { type: "steps", n: i ? 5200 + ((i * 1733) % 6400) : 5430 });
      log(d, { type: "food", meal: "breakfast", name: "Aveia em flocos", g: 60, kcal: 225, p: 8, c: 36, f: 4 });
      log(d, { type: "food", meal: "breakfast", name: "Banana", g: 110, kcal: 98, p: 1, c: 25, f: 0 });
      log(d, { type: "food", meal: "lunch", name: "Peito de frango grelhado", g: 180, kcal: 297, p: 56, c: 0, f: 6 });
      log(d, { type: "food", meal: "lunch", name: "Arroz branco cozido", g: 200, kcal: 260, p: 5, c: 56, f: 1 });
      if (i) { log(d, { type: "food", meal: "dinner", name: "Bacalhau à Brás", g: 350 + (i % 5) * 45, kcal: 665 + (i % 5) * 86, p: 39, c: 39, f: 42 }); log(d, { type: "food", meal: "snack", name: "Iogurte grego natural", g: 150, kcal: 146, p: 14, c: 5, f: 8 }); log(d, { type: "food", meal: "snack", name: "Amêndoas", g: 50, kcal: 290, p: 11, c: 11, f: 25 }); }
      if (i % 2 === 0) log(d, i % 4 ? { type: "ex", ex: "corrida", min: 32, km: 5.1, kcal: 373 } : { type: "ex", ex: "forca", min: 45, kcal: 291 });
      if (i % 6 === 0) log(d, { type: "weight", kg: 77 - 3 * (1 - i / 24) });
    }
  }
  return { docs, user: fresh ? null : { uid: me, email: "demo@fituptogether.pt", name: "Afonso Silva", verified: true, password: true } };
}
const fresh = new URLSearchParams(location.search).get("demo") === "novo";
D = load(); if (!D || D.fresh !== fresh) { D = { ...seed(fresh), fresh }; save(); }
const setUser = (u) => { D.user = u; save(); userCb?.(u); };

export const store = {
  gone: () => ({ __: "gone" }),
  demo: true, now: () => Date.now(), union: (...v) => ({ __: U, v }), remove: (...v) => ({ __: R, v }),
  onUser: (cb) => { userCb = cb; setTimeout(() => cb(D.user), 0); },
  google: async () => { await wait(); setUser({ uid: "eu", email: "demo@fituptogether.pt", name: "Afonso Silva", verified: true }); },
  signIn: async (email) => { await wait(); setUser({ uid: "eu", email, name: "", verified: true, password: true }); },
  signUp: async (email) => { await wait(); setUser({ uid: "eu", email, name: "", verified: false, password: true }); },
  reset: async () => {}, signOut: async () => setUser(null), deleteUser: async () => setUser(null),
  get: async (p) => { await wait(5); return D.docs[p] ? { id: p.split("/").pop(), ...D.docs[p] } : null; },
  list: async (p, o) => { await wait(5); return rows(p, o); },
  set: async (p, d, m) => { D.docs[p] = apply(D.docs[p], d, m); ping(); },
  update: async (p, d) => { D.docs[p] = apply(D.docs[p], d, true); ping(); },
  add: async (p, d) => { const id = uid(); D.docs[`${p}/${id}`] = apply({}, d); ping(); return id; },
  limited: async (kind, me, writes) => { for (const [p, d] of writes) D.docs[p] = apply({}, d); ping(); },
  rename: async (me, from, to) => { await wait(300); const d = { username: to, handleAt: Date.now() }; D.docs[`usernames/${to}`] = { uid: me }; delete D.docs[`usernames/${from}`]; for (const p of [`profiles/${me}`, `users/${me}`]) D.docs[p] = { ...D.docs[p], ...d }; ping(); },
  newId: () => uid(),
  del: async (p) => { delete D.docs[p]; ping(); },
  delMany: async (ps) => { ps.forEach((p) => delete D.docs[p]); ping(); },
  watch: (p, o, cb) => { let last; const f = () => { const r = rows(p, o), s = JSON.stringify(r); if (s !== last) { last = s; cb(r); } }; subs.add(f); setTimeout(f, 0); return () => subs.delete(f); },
  watchDoc: (p, cb) => { const f = () => cb(D.docs[p] ? { id: p.split("/").pop(), ...D.docs[p] } : null); subs.add(f); setTimeout(f, 0); return () => subs.delete(f); },
};
