import "@fontsource-variable/nunito/wght.css";
import "./style.css";
import { S, setStore, store, mem } from "./state.js";
import { TAKEN, splash, leave, onboarding, auth, plan, setup } from "./flow.js";
import { startApp, stopApp } from "./app.js";
import { $, root, mascot, message, toast, oops } from "./ui.js";
import { handle } from "./calc.js";

splash();
const demo = new URLSearchParams(location.search).has("demo");
setStore((await (demo ? import("./demo.js") : import("./firebase.js"))).store);

let turn = 0;
store.onUser(async (u) => {
  const mine = ++turn;
  stopApp(); S.user = u; S.me = null; S.sub = null;
  if (!u) { splash(); await leave(); if (mine !== turn) return; return mem.get("seen") || demo && location.search.includes("novo") === false ? auth("in") : onboarding(); }
  splash();
  try {
    const [me, sub] = await Promise.all([store.get(`users/${u.uid}`), store.get(`activations/${u.uid}`)]);
    if (mine !== turn) return;
    // Contas da primeira versão guardavam o pagamento no próprio utilizador
    S.sub = sub ? { ...sub, active: sub.active !== false } : (me?.active ? { active: true, plan: me.plan || "trial", createdAt: me.paidAt || Date.now(), trialEnds: (me.paidAt || Date.now()) + 7 * 864e5 } : null);
    S.me = me;
    await leave(); if (mine !== turn) return;
    route();
  } catch (e) { if (mine === turn) broken(e); }
});

/** Ordem: conta, pagamento, perguntas, app. Quem já pagou entra direto. */
function route() {
  if (!S.sub?.active) return plan(route);
  if (!S.me?.consentAt || !S.me.username || !S.me.birth) return setup(old(S.me), finish);
  startApp();
}
const old = (m) => m ? { ...Object.fromEntries(Object.entries({ name: m.name || m.username, username: handle(m.username || ""), height: m.height || m.altura, weight: m.weight || m.peso, goal: m.goal || m.objetivo, birth: m.birth, sex: m.sex, activity: m.activity }).filter(([, v]) => v != null)), } : {};

async function finish(a) {
  const uid = S.user.uid, now = Date.now(), before = S.me || {};
const taken = await store.get(`usernames/${a.username}`);
  if (!taken) { try { await store.set(`usernames/${a.username}`, { uid }); } catch (e) { throw e.code === "permission-denied" ? oops(TAKEN) : e; } }
  else if (taken.uid !== uid) throw oops(TAKEN);
  const me = { ...a, startWeight: before.startWeight || a.weight, consentAt: now, createdAt: before.createdAt || now, v: before.v || 2, seen: before.seen || {}, remind: { on: false, every: 2, until: 21 } };
  await store.set(`users/${uid}`, me, true);
  await store.set(`profiles/${uid}`, { name: a.name, username: a.username, streaks: {}, updatedAt: now }, true);
  S.me = { ...before, ...me }; location.hash = "hoje"; startApp(true);
}
function broken(e) {
  console.error(e);
  root().innerHTML = `<main class="ok"><img src="${mascot}" alt="" width="130"><h1>Não conseguimos abrir a tua conta</h1><p>${message(e)}</p><button class="btn" data-r>Tentar outra vez</button><button class="btn ghost" data-o>Sair da conta</button></main>`;
  $("[data-r]").onclick = () => location.reload(); $("[data-o]").onclick = () => store.signOut();
}
addEventListener("offline", () => toast("Estás sem internet. O que registares fica guardado e segue depois."));
if ("serviceWorker" in navigator && import.meta.env.PROD) navigator.serviceWorker.register("./sw.js").catch(() => {});
