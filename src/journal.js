// Diário de registos. Poupa a base de dados: um documento por mês e vários toques juntos numa só gravação.
import { S, store, mem } from "./state.js";
import { iso, shift } from "./calc.js";
const WAIT = 5000, monthOf = (d) => d.slice(0, 7);
let uid, base, pend, timer, off, onChange, onError, last = 0, ready = false;
const key = () => `pend-${uid}`, path = (m) => `users/${uid}/months/${m}`;
const rebuild = () => {
  const out = [];
  for (const m of new Set([...Object.keys(base), ...Object.keys(pend)])) for (const [id, l] of Object.entries({ ...base[m], ...pend[m] })) if (l) out.push({ id, ...l });
  S.logs = out; onChange();
};
export async function open(user, change, fail) {
  uid = user; base = {}; onChange = change; onError = fail; ready = false; pend = store.demo ? {} : mem.get(key(), {});
  if (!S.me.v) await migrate();
  off = store.watch(`users/${uid}/months`, { where: [["m", ">=", monthOf(shift(iso(), -400))]] }, (r) => { base = Object.fromEntries(r.map((x) => [x.m, x.items || {}])); ready = true; rebuild(); }, onError);
  if (Object.keys(pend).length) plan();
  document.addEventListener("visibilitychange", hidden); addEventListener("pagehide", flush);
}
export function close() { if (!uid) return; flush(); off?.(); off = null; clearTimeout(timer); timer = null; document.removeEventListener("visibilitychange", hidden); removeEventListener("pagehide", flush); uid = null; }
export const isReady = () => ready;
const hidden = () => { if (document.visibilityState === "hidden") flush(); };
const plan = () => { if (!timer) timer = setTimeout(flush, Math.max(WAIT, last + WAIT - Date.now())); };
function put(date, id, v) { const m = monthOf(date); (pend[m] ||= {})[id] = v; if (!store.demo) mem.set(key(), pend); rebuild(); plan(); }
export function add(log) { const id = store.newId(); put(log.date, id, { createdAt: Date.now(), ...log }); return id; }
export function remove(id) { const l = S.logs.find((x) => x.id === id); if (l) put(l.date, id, null); }
/** Grava o que está à espera. Se falhar, guarda e tenta mais tarde. */
export function flush() {
  clearTimeout(timer); timer = null;
  if (!uid || !Object.keys(pend).length) return;
  const sent = pend, u = uid; pend = {}; last = Date.now();
  for (const [m, items] of Object.entries(sent)) {
    base[m] = { ...base[m], ...items };
    store.set(`users/${u}/months/${m}`, { m, at: store.now(), items: Object.fromEntries(Object.entries(items).map(([id, v]) => [id, v || store.gone()])) }, true).then(
      () => { if (uid === u && !store.demo) mem.set(key(), pend); },
      (e) => { if (uid !== u) return; pend[m] = { ...items, ...pend[m] }; mem.set(key(), pend); rebuild(); clearTimeout(timer); timer = setTimeout(flush, 30000); if (e.code !== "permission-denied" || Date.now() - last > 20000) onError(e); });
  }
}
/** Passa os registos da versão antiga (um documento cada) para o formato por mês. */
async function migrate() {
  const old = await store.list(`users/${uid}/logs`), by = {};
  old.forEach(({ id, ...l }) => { if (l.date) (by[monthOf(l.date)] ||= {})[id] = l; });
  for (const [m, items] of Object.entries(by)) await store.set(path(m), { m, at: store.now(), items }, true);
  await store.set(`users/${uid}`, { v: 2 }, true); S.me.v = 2;
  if (old.length) await store.delMany(old.map((l) => `users/${uid}/logs/${l.id}`));
}
export const wipe = async () => { const u = uid; clearTimeout(timer); timer = null; pend = {}; mem.set(key(), {}); await store.delMany((await store.list(`users/${u}/months`)).map((x) => `users/${u}/months/${x.id}`)); };
