// A app depois de entrar: cinco separadores e tudo o que abre a partir deles.
import { S, store, mem, PRICE, PRIVACY, KEY } from "./state.js";
import { $, $$, em, ic, esc, num, root, mascot, avatar, toast, sheet, ask, busy, oops, ring, bar, top, fields, message, COLORS } from "./ui.js";
import { iso, shift, parse, monday, daysBetween, targets, sumDay, streak, best, badges, burn, stepKcal, EXERCISES, METRICS, SETS, CHALLENGES, challengeValue, chatRun, chatNext, clean, handle, handleFree, HANDLE_DAYS, trialLeft, GOALS, ACTIVITY } from "./calc.js";
import { FOODS, searchLocal, searchOnline } from "./foods.js";
import * as journal from "./journal.js";
import { medal, locked } from "./medals.js";
import { coach, praise } from "./coach.js";
import { openShare } from "./share.js";
import { openCamera } from "./camera.js";

const MEALS = { breakfast: "Pequeno-almoço", lunch: "Almoço", dinner: "Jantar", snack: "Lanches" };
const TABS = [["hoje", "Hoje", "today"], ["grupos", "Grupos", "groups"], ["amigos", "Amigos", "friends"], ["atividade", "Atividade", "activity"], ["perfil", "Perfil", "profile"]];
const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];
const CATS = [["Corrida", "run"], ["Força", "muscle"], ["Água", "drop"], ["Alimentação", "lunch"], ["Bem-estar", "yoga"], ["Geral", "people"]];
const cat = (c) => CATS.find((x) => x[0] === c) || CATS[5];
const MC = { water: "#1f8fff", ex: "#ff8a1f", food: "#12b85a" };
let offs = [], tab = "hoje", stat = "kcal", timer = null, filter = "";
const uid = () => S.user.uid, U = (p = "") => `users/${uid()}${p}`;
const log = async (o) => journal.add({ date: S.day, ...o });
const dayLogs = (d) => S.logs.filter((l) => l.date === d);
const goals = () => { const t = targets(S.me); return { ...t, ...(S.me.custom || {}) }; };
const act = () => { const o = { water: [], ex: [], food: [] }; S.logs.forEach((l) => o[l.type]?.push(l.date)); return o; };
const streaks = () => { const a = act(); return Object.fromEntries(Object.keys(METRICS).map((k) => [k, streak(a[k])])); };
const topStreak = () => { const s = streaks(); return Math.max(0, ...(S.me.metrics || Object.keys(METRICS)).map((k) => s[k])); };
const when = (d) => d === iso() ? "Hoje" : d === shift(iso(), -1) ? "Ontem" : parse(d).toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" });
const clock = (t) => t ? new Date(t).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }) : "";
const save = (p) => store.catch ? p : Promise.resolve(p).catch((e) => toast(message(e), "bad"));
const first = (n) => esc((n || "").split(" ")[0]);

export function stopApp() { offs.forEach((f) => f()); offs = []; clearInterval(timer); timer = null; journal.close(); clearTimeout(pubT); parade = []; marching = false; loaded = {}; $$("dialog").forEach((d) => d.remove()); S.logs = []; S.friends = []; S.groups = []; }
export function startApp(isNew) {
  stopApp(); S.day = iso();
  root().innerHTML = `<div class="shell"><nav class="nav" aria-label="Principal"><b class="nav-logo"><img src="${mascot}" alt="" width="36">FitUpTogether</b>${TABS.map(([k, t, i]) => `<a href="#${k}" data-t="${k}">${ic(i, 24)}<span>${t}</span><em hidden></em></a>`).join("")}</nav><main id="v" tabindex="-1"></main></div>`;
  const fail = (e) => { console.error(e); toast(message(e), "bad"); };
  journal.open(uid(), () => { draw(); publish(); checkMedals(); }, fail).catch(fail);
  offs.push(store.watch("friendships", { where: [["uids", "array-contains", uid()]] }, async (r) => { S.friends = r; loaded.f = true; await people(r.flatMap((f) => f.uids)); dots(); if (tab !== "hoje") draw(); checkMedals(); }));
  offs.push(store.watch("groups", { where: [["members", "array-contains", uid()]] }, (r) => { S.groups = r; loaded.g = true; if (tab === "grupos") draw(); publish(); checkMedals(); }));
  const go = () => { const h = location.hash.slice(1); tab = TABS.some((t) => t[0] === h) ? h : "hoje"; draw(true); scrollTo(0, 0); };
  addEventListener("hashchange", go); offs.push(() => removeEventListener("hashchange", go));
  const back = () => { if (document.visibilityState === "visible" && S.today !== iso()) { if (S.day === S.today) S.day = iso(); S.today = iso(); draw(); } };
  S.today = iso(); document.addEventListener("visibilitychange", back); offs.push(() => document.removeEventListener("visibilitychange", back));
  timer = setInterval(() => { back(); remind(); }, 6e4);
  root().onclick = click; go();
  if (isNew) toast("Tudo pronto. Começa por beber um copo de água.");
  const left = trialLeft(S.sub); if (left !== null && left > 0 && left <= 2 && mem.get("warn") !== iso()) { mem.set("warn", iso()); toast(`A experiência grátis acaba dentro de ${left} ${left === 1 ? "dia" : "dias"}.`); }
}
async function people(ids) {
  const keep = mem.get("people", {}), now = Date.now(); let fresh = false;
  await Promise.all([...new Set(ids)].filter((i) => i && !S.profiles[i]).map(async (i) => {
    if (!store.demo && keep[i] && now - keep[i].t < 6e5) { S.profiles[i] = keep[i].p; return; }
    try { const p = (await store.get(`profiles/${i}`)) || { name: "Conta apagada" }; S.profiles[i] = p; keep[i] = { t: now, p: { name: p.name, username: p.username, color: p.color, streaks: p.streaks, medals: p.medals } }; fresh = true; } catch { /* sem acesso */ }
  }));
  if (fresh && !store.demo) mem.set("people", keep);
}
function dots() { const n = S.friends.filter((f) => f.status === "pending" && f.from !== uid()).length, e = $('[data-t="amigos"] em'); if (e) { e.hidden = !n; e.textContent = n; } }
/** Partilha as sequências com os amigos e o valor do desafio com os grupos. */
let pubT;
function publish() {
  // Espera 15 segundos e só escreve se algo mudou, para poupar a base de dados.
  clearTimeout(pubT); pubT = setTimeout(() => {
    if (!S.me || !S.user || !journal.isReady()) return;
    const once = (k, v, go) => { const id = `pub-${uid()}-${k}`; if (mem.get(id) === v) return; mem.set(id, v); go().catch((e) => { mem.set(id, null); console.warn(e); }); };
    const md = Object.fromEntries(allBadges().filter((b) => b.level).map((b) => [b.key, b.level])), p = { name: S.me.name, username: S.me.username, ...(S.me.color ? { color: S.me.color } : {}), streaks: streaks(), medals: md };
    once("profile", JSON.stringify(p), () => store.set(`profiles/${uid()}`, { ...p, updatedAt: store.now() }, true));
    const week = monday(iso()), mine = S.logs.filter((l) => l.date >= week);
    S.groups.forEach((g) => { if (!g.challenge) return; const value = challengeValue(g.challenge.type, mine); once(g.id, `${week}${value}${g.challenge.type}`, () => store.set(`groups/${g.id}/progress/${uid()}`, { name: S.me.name, value, week })); });
  }, store.demo ? 300 : 15000);
}
/* ---------- Insígnias e celebrações ---------- */
let parade = [], marching = false, loaded = {};
/** Compara com o que a pessoa já tinha e festeja o que é novo. */
function checkMedals() {
  if (!S.me || !journal.isReady() || !loaded.f || !loaded.g) return;
  const b = allBadges(), now = Object.fromEntries(b.map((x) => [x.key, x.level]));
  if (!S.me.seen) { S.me.seen = now; store.set(U(), { seen: now }, true).catch(console.warn); return; }
  const won = b.filter((x) => x.level > (S.me.seen[x.key] || 0)); if (!won.length) return;
  won.forEach((x) => { S.me.seen = { ...S.me.seen, [x.key]: x.level }; parade.push(x); });
  store.set(U(), { seen: S.me.seen }, true).catch(console.warn); march();
}
function march() {
  if (marching || !parade.length) return; marching = true;
  const go = () => { if (!parade.length) { marching = false; return; } if ($("dialog")) return setTimeout(go, 700); celebrate(parade.shift(), () => { marching = false; setTimeout(march, 350); }); };
  setTimeout(go, 700);
}
const toCard = (b) => ({ id: `m-${b.key}`, name: b.titles[b.level - 1], kind: b.key, level: b.level, big: num(b.key === "min" ? b.steps[b.level - 1] / 60 : b.steps[b.level - 1]), l1: b.key === "min" ? (b.level === 1 ? "hora de treino" : "horas de treino") : b.unit, l2: `Insígnia “${b.titles[b.level - 1]}” conquistada` });
function celebrate(b, done) {
  const n = b.steps[b.level], name = b.titles[b.level - 1], bits = Array.from({ length: 42 }, (_, i) => `<i style="--x:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * 0.9).toFixed(2)}s;--t:${(2.2 + Math.random() * 1.8).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--c:${["#c8f560", "#ffcf45", "#ff8ac8", "#6cc6ff", "#fff", "#ff9f4a"][i % 6]}"></i>`).join("");
  const s = sheet(`<div class="confetti" aria-hidden="true">${bits}</div><div class="won"><span class="halo" aria-hidden="true"></span>${medal(b.key, b.level, 190)}</div><p class="won-k">Nova insígnia</p><h2>${name}</h2><p class="won-t">${esc(praise(b.key, b.key === "min" ? b.steps[b.level - 1] : b.value, S.me.goal, b.level))}</p>${n ? `<div class="won-n"><span>${locked(b.key, b.level + 1, 44)}</span><p>A seguir: <b>${b.titles[b.level]}</b>${bar(b.value / n, "#c8f560", "Progresso")}<small>${num(Math.min(b.value, n))} de ${num(n)} ${b.unit}</small></p></div>` : '<p class="won-t"><b>Chegaste ao nível máximo deste tema!</b></p>'}<button class="btn lime" data-close>Continuar</button><button class="btn clear" data-sh>${ic("share", 18)} Partilhar</button>`, { full: true, cls: "win", label: `Nova insígnia: ${name}`, onClose: done });
  navigator.vibrate?.([30, 60, 30]); $("[data-sh]", s.el).onclick = () => { s.close(); setTimeout(() => openShare([toCard(b)]), 230); };
}
/** Frase curta quando o primeiro registo do dia aumenta a sequência. */
const grew = (type) => { if (S.day !== iso() || dayLogs(iso()).filter((l) => l.type === type).length !== 1) return ""; const n = streaks()[type]; return n < 2 || SETS[type].steps[S.me.seen?.[type] || 0] === n ? "" : ` Já vais em ${n} dias seguidos.`; };
const runLevel = (n) => Math.max(1, SETS.chat.steps.filter((x) => n >= x).length);
/** Tudo o que se pode partilhar neste momento. */
function cards() {
  const st = streaks(), t = sumDay(dayLogs(iso())), g = goals(), b = Object.fromEntries(allBadges().map((x) => [x.key, x])), L = (k) => Math.max(1, b[k].level), out = [];
  if (st.water) out.push({ id: "water", name: "Água", kind: "water", level: L("water"), big: num(st.water), l1: st.water === 1 ? "dia a beber água" : "dias seguidos a beber água", l2: "Copo a copo, de forma saudável" });
  if (st.food) out.push({ id: "food", name: "Alimentação", kind: "food", level: L("food"), big: num(st.food), l1: st.food === 1 ? "dia a cuidar da alimentação" : "dias seguidos a cuidar da alimentação", l2: { perder: "Com calma e com regularidade", ganhar: "A comer para crescer", manter: "Em equilíbrio" }[S.me.goal] || "" });
  if (st.ex) out.push({ id: "ex", name: "Treino", kind: "ex", level: L("ex"), big: num(st.ex), l1: st.ex === 1 ? "dia de treino" : "dias seguidos a mexer-me", l2: "Ao meu ritmo" });
  dayLogs(iso()).filter((l) => l.type === "ex").forEach((l) => { const e = EXERCISES.find((x) => x[0] === l.ex)?.[1] || "Treino"; out.push({ id: `t-${l.id}`, name: `${e} de hoje`, kind: "ex", level: L("ex"), big: l.km ? `${num(l.km, 1)} km` : `${num(l.min)} min`, l1: `de ${e.toLowerCase()}`, l2: l.km ? `${num(l.min)} min, ${num(l.kcal)} kcal` : `Cerca de ${num(l.kcal)} kcal` }); });
  if (t.steps) out.push({ id: "steps", name: "Passos", kind: "ex", level: 1, big: num(t.steps), l1: "passos hoje", l2: t.steps >= g.steps ? "Meta cumprida" : `A caminho dos ${num(g.steps)}` });
  S.friends.filter((f) => f.status === "accepted" && chatRun(f)).forEach((f) => { const n = chatRun(f), p = (S.profiles[other(f)]?.name || "um amigo").split(" ")[0]; out.push({ id: `c-${f.id}`, name: `Conversa com ${p}`, kind: "chat", level: runLevel(n), big: num(n), l1: `${n === 1 ? "dia" : "dias seguidos"} a falar com ${p}`, l2: "A puxar um pelo outro" }); });
  Object.values(b).filter((x) => x.level).forEach((x) => out.push(toCard(x)));
  return out;
}
const tray = (m, size = 30) => { const l = Object.keys(SETS).filter((k) => m?.[k]); return l.length ? `<span class="tray" role="img" aria-label="Insígnias: ${l.map((k) => SETS[k].titles[m[k] - 1]).join(", ")}">${l.map((k) => medal(k, m[k], size)).join("")}</span>` : ""; };
function draw(enter) {
  const v = $("#v"); if (!v) return;
  $$(".nav a").forEach((a) => a.dataset.t === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const views = { hoje, grupos, amigos, atividade, perfil };
  v.innerHTML = views[tab](); v.className = `v-${tab}${enter ? " enter" : ""}`; dots();
  if (tab === "grupos") discover();
  if (tab === "hoje") flow();
}

/* ---------- Hoje ---------- */
/** Nível da água. Vive fora do ecrã, para continuar a subir mesmo que o ecrã seja redesenhado a meio. */
const sea = { v: 0, vel: 0, ml: 0, to: 0, toMl: 0, raf: 0, t: 0 };
function flow() {
  sea.toMl = sumDay(dayLogs(S.day)).water; sea.to = Math.min(1, sea.toMl / goals().water);
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) { Object.assign(sea, { v: sea.to, ml: sea.toMl, vel: 0 }); return paintSea(); }
  if (!sea.raf) { sea.t = performance.now(); sea.raf = requestAnimationFrame(rise); }
}
function rise(now) {
  const dt = Math.min(0.032, (now - sea.t) / 1000); sea.t = now;
  sea.vel += ((sea.to - sea.v) * 26 - sea.vel * 5.2) * dt; sea.v += sea.vel * dt; sea.ml += (sea.toMl - sea.ml) * Math.min(1, dt * 5);
  if (Math.abs(sea.to - sea.v) < 0.001 && Math.abs(sea.vel) < 0.002) Object.assign(sea, { v: sea.to, ml: sea.toMl, vel: 0 });
  sea.raf = paintSea() && (sea.v !== sea.to || sea.vel) ? requestAnimationFrame(rise) : 0;
}
function paintSea() {
  const e = $(".sea"); if (!e) return false;
  e.style.setProperty("--lv", sea.v.toFixed(4)); e.style.setProperty("--am", (1 + Math.min(1.6, Math.abs(sea.vel) * 5)).toFixed(3));
  $("[data-ml]:not(button)").textContent = num(Math.round(sea.ml / 10) / 100, 2); return true;
}
function drip(big) {
  const c = $(".water"); if (!c || matchMedia("(prefers-reduced-motion:reduce)").matches) return; const r = c.getBoundingClientRect(), top = r.top + r.height * (1 - Math.min(0.92, sea.v)) - 10;
  (big ? [0.55, 0.68, 0.8] : [0.68]).forEach((x, i) => { const d = document.createElement("i"); d.className = "drip"; d.innerHTML = em("drop", big ? 30 : 34); d.style.left = `${r.left + r.width * x}px`; document.body.append(d);
    d.animate([{ top: `${r.top - 34}px`, opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)", offset: 0.25 }, { top: `${top}px`, opacity: 1, transform: "scale(.9,1.12)", offset: 0.94 }, { top: `${top + 8}px`, opacity: 0, transform: "scale(1.7,.3)" }], { duration: 480, delay: i * 90, easing: "cubic-bezier(.5,0,.9,.6)", fill: "both" }).finished.then(() => d.remove(), () => d.remove()); });
}
function week() {
  const m = monday(S.day);
  return `<div class="week" role="group" aria-label="Escolher o dia">${DOW.map((d, i) => { const x = shift(m, i), n = dayLogs(x).length; return `<button data-a="day" data-d="${x}" ${x > iso() ? "disabled" : ""} aria-pressed="${x === S.day}" aria-label="${when(x)}"><span>${d}</span><b>${parse(x).getDate()}</b><i class="${n ? "on" : ""}"></i></button>`; }).join("")}</div>`;
}
function hoje() {
  const logs = dayLogs(S.day), t = sumDay(logs), g = goals(), burnt = t.ex + stepKcal(t.steps, S.me.weight), left = g.kcal + burnt - t.kcal, st = topStreak(), h = new Date().getHours();
  const total = g.kcal + burnt;
  const macro = (n, v, max, c) => `<div><span>${n}</span>${bar(v / max, c, `${n}: ${Math.round(v)} de ${max} gramas`)}<small><b>${Math.round(v)}</b> / ${max} g</small></div>`;
  const lastW = [...S.logs].filter((l) => l.type === "weight" && l.date <= S.day).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  const glasses = Math.round(g.water / 250), had = Math.floor(t.water / 250);
  return `<header class="hi"><a href="#perfil" aria-label="Perfil">${avatar(S.me, 46)}</a><p><small>${h < 6 ? "Boa noite" : h < 13 ? "Bom dia" : h < 20 ? "Boa tarde" : "Boa noite"}</small><b>${first(S.me.name)}</b></p><button class="flame" data-a="streak" aria-label="Sequência de ${st} dias">${em("fire", 24)}<b>${st}</b></button><button class="rb" data-a="remind" aria-label="Lembretes de água">${ic("bell")}</button></header>
  <div class="dayrow"><button class="rb s" data-a="wk" data-n="-7" aria-label="Semana anterior">${ic("back", 16)}</button><h1>${when(S.day)}</h1><button class="rb s" data-a="wk" data-n="7" aria-label="Semana seguinte" ${monday(S.day) >= monday(iso()) ? "disabled" : ""}>${ic("next", 16)}</button></div>${week()}${trio()}${tip()}
  <div class="grid">
  <section class="card hero"><div class="hero-t">${ring(t.kcal / total, 156, 15, "#c8f560", "rgba(255,255,255,.16)", `<b>${num(Math.abs(left))}</b><small>${left < 0 ? "kcal a mais" : "kcal restantes"}</small>`)}
    <dl><div>${em("target", 26)}<dt>Meta</dt><dd>${num(g.kcal)}</dd></div><div>${em("plate", 26)}<dt>Comida</dt><dd>${num(t.kcal)}</dd></div><div>${em("fire", 26)}<dt>Exercício</dt><dd>${num(burnt)}</dd></div></dl></div>
    <div class="macros">${macro("Proteína", t.p, g.p, "#c8f560")}${macro("Hidratos", t.c, g.c, "#ffd166")}${macro("Gordura", t.f, g.f, "#ff9d5c")}</div></section>
  <section class="card water"><div class="sea" aria-hidden="true" style="--lv:${sea.v}"><i></i><i></i></div><div class="c-h">${em("drop", 30)}<h2>Água</h2></div>
    <p class="wl"><b data-ml>${num(sea.ml / 1000, 2)}</b> de ${num(g.water / 1000, 2)} L<small>${t.water >= g.water ? "Meta cumprida!" : had ? `${glasses - had === 1 ? "Falta" : "Faltam"} ${glasses - had} ${glasses - had === 1 ? "copo" : "copos"}` : "Começa com um copo"}</small></p>
    <div class="btns"><button class="rb s" data-a="unwater" aria-label="Tirar o último copo" ${t.water ? "" : "disabled"}>${ic("minus", 16)}</button><button class="btn blue sm" data-a="water" data-ml="250">${ic("plus", 16)} Copo 250 ml</button><button class="btn pale sm" data-a="water" data-ml="500">500 ml</button></div></section>
  <div class="duo"><button class="card mini" data-a="steps"><span class="c-h">${em("shoe", 30)}<b>Passos</b></span><strong>${num(t.steps)}</strong>${bar(t.steps / g.steps, "#e8508b", "Passos")}<small>Meta ${num(g.steps)}</small></button>
    <button class="card mini" data-a="ex"><span class="c-h">${em("run", 30)}<b>Treino</b></span><strong>${num(t.min)} <small>min</small></strong><small>${t.min ? `${num(t.ex)} kcal${t.km ? `, ${num(t.km, 1)} km` : ""}` : "Regista um treino"}</small></button></div>
  <section class="meals"><h2>Refeições</h2>${Object.entries(MEALS).map(([k, n]) => { const f = logs.filter((l) => l.type === "food" && (l.meal || "snack") === k), kc = f.reduce((a, x) => a + (x.kcal || 0), 0); return `<article class="card meal"><button class="meal-m" data-a="meal" data-m="${k}">${em(k, 38)}<span><b>${n}</b><small>${f.length ? esc(f.map((x) => x.name).join(", ")) : "Ainda sem registos"}</small></span><strong>${f.length ? `${num(kc)}<small> kcal</small>` : ""}</strong></button><button class="rb g" data-a="food" data-m="${k}" aria-label="Juntar a ${n}">${ic("plus", 18)}</button></article>`; }).join("")}</section>
  <button class="card weight" data-a="weight">${em("scale", 38)}<span><b>Peso</b><small>${lastW ? `Último registo: ${lastW.date === S.day ? "hoje" : parse(lastW.date).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })}` : "Regista uma vez por semana"}</small></span><strong>${num(lastW?.kg ?? S.me.weight, 1)}<small> kg</small></strong></button>
  </div>
  <div class="find"><button data-a="food">${ic("search")}<span>Procurar um alimento</span></button><button data-a="scan" aria-label="Abrir a câmara">${ic("camera", 25)}</button></div>`;
}
const mealNow = () => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 19 ? "snack" : "dinner"; };

function foodSheet(meal = mealNow(), scan) {
  const s = sheet(`${top("Juntar alimento")}<div class="picker seg2" role="group" aria-label="Refeição">${Object.entries(MEALS).map(([k, n]) => `<button data-m="${k}" aria-pressed="${k === meal}">${n}</button>`).join("")}</div>
    <div class="search">${ic("search")}<input type="search" placeholder="Arroz, skyr, banana…" aria-label="Procurar alimento" enterkeyhint="search"><button data-scan aria-label="Abrir a câmara">${ic("camera", 25)}</button></div><div class="res"></div>`, { full: true, label: "Juntar alimento" });
  const q = $("input", s.el), res = $(".res", s.el); let list = [], t, run = 0;
  const rowF = (f, i) => `<button class="fr" data-i="${i}"><span><b>${esc(f.name)}</b><small>${f.brand ? `${esc(f.brand)}, ` : ""}${num(f.g)} g, ${esc(f.unit)}</small></span><strong>${num((f.kcal * f.g) / 100)}<small> kcal</small></strong>${ic("plus", 18)}</button>`;
  const show = (l, head, foot = "") => { list = l; res.innerHTML = `${head ? `<h3>${head}</h3>` : ""}${l.map(rowF).join("")}${foot}<button class="btn pale" data-own>Criar alimento à mão</button>`; };
  const start = () => { const seen = new Set(), rec = []; [...S.logs].filter((l) => l.type === "food" && l.g && l.name).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).forEach((l) => { if (seen.has(l.name) || rec.length > 7) return; seen.add(l.name); rec.push({ name: l.name, brand: l.brand, g: l.g, unit: "última vez", kcal: (l.kcal / l.g) * 100, p: (l.p / l.g) * 100, c: (l.c / l.g) * 100, f: (l.f / l.g) * 100 }); }); show(rec.length ? rec : FOODS.filter((f) => /^(Aveia|Banana|Ovo coz|Peito|Arroz br|Iogurte nat|Sopa|Pão de m)/.test(f.name)), rec.length ? "Os teus mais recentes" : "Sugestões"); };
  start();
  const find = async () => {
    const v = q.value.trim(), me = ++run; if (v.length < 2) return start();
    const loc = searchLocal(v).slice(0, 12); show(loc, "", '<p class="load">A procurar mais produtos…</p>');
    try { const on = await searchOnline(v); if (me !== run) return; show([...loc, ...on], "", loc.length + on.length ? "" : `<p class="empty">Não encontrámos “${esc(v)}”. Cria-o à mão, só precisas das calorias.</p>`); }
    catch { if (me === run) show(loc, "", '<p class="empty">A lista de produtos de supermercado não respondeu. Podes usar estes ou criar à mão.</p>'); }
  };
  q.oninput = () => { clearTimeout(t); t = setTimeout(find, 450); };
  s.el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.m) { meal = b.dataset.m; $$("[data-m]", s.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    if (b.dataset.i) amount(list[+b.dataset.i]);
    if ("own" in b.dataset) own();
    if ("scan" in b.dataset) scanner();
  });
  const add = async (f, g) => { const k = g / 100; await log({ type: "food", meal, name: f.name, ...(f.brand ? { brand: f.brand } : {}), g, kcal: Math.round(f.kcal * k), p: Math.round(f.p * k * 10) / 10, c: Math.round(f.c * k * 10) / 10, f: Math.round(f.f * k * 10) / 10 }); toast(`${f.name}: ${num(f.kcal * k)} kcal ${meal === "snack" ? "nos lanches" : `no ${MEALS[meal].toLowerCase()}`}.${grew("food")}`); };
  const amount = (f) => {
    const a = sheet(`<h2>${esc(f.name)}</h2>${f.brand ? `<p class="soft">${esc(f.brand)}</p>` : ""}<div class="amt"><button class="rb" data-s="-1" aria-label="Menos">${ic("minus")}</button><label><input inputmode="decimal" value="${Math.round(f.g)}" aria-label="Quantidade em gramas"><span>g</span></label><button class="rb" data-s="1" aria-label="Mais">${ic("plus")}</button></div>
      <div class="chips c">${[0.5, 1, 2].map((m) => `<button data-x="${m}">${{ 0.5: "Meia dose", 1: "1 dose", 2: "2 doses" }[m]}</button>`).join("")}<button data-g="100">100 g</button></div><div class="nut"></div><button class="btn" data-add>Juntar</button>`, { label: f.name });
    const i = $("input", a.el), val = () => Math.max(0, +i.value.replace(",", ".") || 0);
    const up = () => { const k = val() / 100; $(".nut", a.el).innerHTML = `<p><b>${num(f.kcal * k)}</b>kcal</p><p><b>${num(f.p * k, 1)} g</b>Proteína</p><p><b>${num(f.c * k, 1)} g</b>Hidratos</p><p><b>${num(f.f * k, 1)} g</b>Gordura</p>`; };
    i.oninput = up; up();
    a.el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.s) i.value = Math.max(5, val() + 10 * b.dataset.s); if (b.dataset.x) i.value = Math.round(f.g * b.dataset.x); if (b.dataset.g) i.value = 100; up();
      if ("add" in b.dataset) busy(b, async () => { if (!(val() > 0 && val() <= 3000)) throw oops("Escreve uma quantidade entre 1 e 3000 g."); const p = add(f, val()); a.close(); s.close(); await p; }); });
  };
  const own = () => {
    const a = sheet(`<h2>Criar alimento</h2><form><label class="fl">Nome<input name="name" maxlength="60" required value="${esc(q.value)}"></label><div class="row2"><label class="fl">Quantidade (g)<input name="g" inputmode="decimal" value="100"></label><label class="fl">Calorias<input name="kcal" inputmode="decimal" required></label></div><div class="row3"><label class="fl">Proteína<input name="p" inputmode="decimal" placeholder="0"></label><label class="fl">Hidratos<input name="c" inputmode="decimal" placeholder="0"></label><label class="fl">Gordura<input name="f" inputmode="decimal" placeholder="0"></label></div><button class="btn">Juntar</button></form>`, { label: "Criar alimento" });
    $("form", a.el).onsubmit = (e) => { e.preventDefault(); const f = fields(e.target), n = (k) => +String(f[k]).replace(",", ".") || 0; busy($("form .btn", a.el), async () => { const g = n("g"); if (!f.name.trim() || !g || !(n("kcal") >= 0 && n("kcal") <= 6000)) throw oops("Falta o nome, a quantidade ou as calorias."); const k = 100 / g, p = add({ name: f.name.trim(), kcal: n("kcal") * k, p: n("p") * k, c: n("c") * k, f: n("f") * k }, g); a.close(); s.close(); await p; }); };
  };
  const scanner = () => openCamera({ onFood: amount, onManual: own });
  if (scan) scanner(); else if (matchMedia("(pointer:fine)").matches) q.focus({ preventScroll: true });
}
function entry(l) {
  const e = l.type === "ex" ? EXERCISES.find((x) => x[0] === l.ex) : null;
  const T = { food: [l.meal || "snack", l.name, `${l.g ? `${num(l.g)} g, ` : ""}${num(l.kcal)} kcal`], water: ["drop", "Água", `${num(l.ml)} ml`], ex: [{ forca: "muscle", corrida: "run", caminhada: "walk", bicicleta: "bike", natacao: "swim", futebol: "ball", hiit: "bolt", yoga: "yoga", danca: "music" }[l.ex] || "watch", l.name || e?.[1] || "Treino", `${num(l.min)} min${l.km ? `, ${num(l.km, 1)} km` : ""}, ${num(l.kcal)} kcal`], steps: ["shoe", "Passos", num(l.n)], weight: ["scale", "Peso", `${num(l.kg, 1)} kg`] }[l.type];
  return T ? `<li>${em(T[0], 30)}<span><b>${esc(T[1])}</b><small>${T[2]}</small></span><button class="rb s" data-del="${l.id}" aria-label="Apagar ${esc(T[1])}">${ic("trash", 16)}</button></li>` : "";
}
function listSheet(title, logs, addMeal) {
  const s = sheet(`<h2>${title}</h2><ul class="ent">${logs.map(entry).join("") || '<li class="empty">Ainda sem registos neste dia.</li>'}</ul>${addMeal ? `<button class="btn" data-more>${ic("plus", 18)} Juntar alimento</button>` : ""}`, { label: title });
  s.el.addEventListener("click", (e) => { const d = e.target.closest("[data-del]"); if (d) { journal.remove(d.dataset.del); d.closest("li").remove(); toast("Registo apagado"); } if (e.target.closest("[data-more]")) { s.close(); foodSheet(addMeal); } });
}
function exSheet() {
  let k = "forca"; const EM = ["muscle", "run", "walk", "bike", "swim", "ball", "bolt", "yoga", "music", "watch"];
  const s = sheet(`<h2>Registar treino</h2><div class="exg">${EXERCISES.map(([v, n], i) => `<button type="button" data-k="${v}" aria-pressed="${v === k}">${em(EM[i], 32)}<span>${n}</span></button>`).join("")}</div><form><div class="row2"><label class="fl">Minutos<input name="min" inputmode="numeric" value="30"></label><label class="fl km">Quilómetros<input name="km" inputmode="decimal" placeholder="Opcional"></label></div><p class="est"></p><button class="btn">Guardar treino</button></form>${dayLogs(S.day).some((l) => l.type === "ex") ? '<button class="link" data-see>Ver treinos deste dia</button>' : ""}`, { label: "Registar treino" });
  const f = $("form", s.el), up = () => { $(".est", s.el).textContent = `Cerca de ${num(burn(k, +f.min.value || 0, S.me.weight))} kcal`; $(".km", s.el).hidden = !["corrida", "caminhada", "bicicleta", "natacao"].includes(k); }; up(); f.oninput = up;
  s.el.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { k = b.dataset.k; $$("[data-k]", s.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); up(); } if (e.target.closest("[data-see]")) { s.close(); listSheet("Treinos", dayLogs(S.day).filter((l) => l.type === "ex")); } });
  f.onsubmit = (e) => { e.preventDefault(); busy($(".btn", f), async () => { const min = Math.round(+f.min.value), km = $(".km", s.el).hidden ? 0 : +f.km.value.replace(",", ".") || 0; if (!(min >= 1 && min <= 600)) throw oops("Escreve entre 1 e 600 minutos."); if (km < 0 || km > 300) throw oops("Confirma os quilómetros."); const p = log({ type: "ex", ex: k, min, ...(km ? { km } : {}), kcal: burn(k, min, S.me.weight) }); s.close(); toast(`Treino guardado.${grew("ex")}`); await p; }); };
}
function numSheet({ title, emo, label, value, text, max, dec, onSave, see }) {
  const s = sheet(`<div class="ctr">${em(emo, 56)}<h2>${title}</h2><p class="soft">${text}</p></div><form><label class="huge"><input name="v" inputmode="${dec ? "decimal" : "numeric"}" value="${value}" aria-label="${label}"><span>${label}</span></label><button class="btn">Guardar</button></form>${see ? '<button class="link" data-see>Ver registos deste dia</button>' : ""}`, { label: title });
  const i = $("input", s.el); i.select();
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); busy($(".btn", s.el), async () => { const v = +i.value.replace(/\s/g, "").replace(",", "."); if (!(v > 0 && v <= max)) throw oops(`Escreve um valor até ${num(max)}.`); const p = onSave(v); s.close(); await p; }); };
  const w = $("[data-see]", s.el); if (w) w.onclick = () => { s.close(); listSheet(title, dayLogs(S.day).filter((l) => l.type === see)); };
}
function streakSheet(kind) {
  const ks = S.me.metrics || Object.keys(METRICS), s = streaks(), k = ks.includes(kind) ? kind : ks.reduce((x, y) => s[y] > s[x] ? y : x, ks[0]), d = act()[k], n = s[k], b = allBadges().find((x) => x.key === k), nx = b.steps.findIndex((x) => x > n), goal = nx < 0 ? null : b.steps[nx], m = monday(iso()), on = d.includes(iso());
  const x = sheet(`<div class="st-top"><button class="rb dark" data-close aria-label="Fechar">${ic("x")}</button><button class="rb dark" data-sh aria-label="Partilhar">${ic("share")}</button></div><div class="st-tabs" role="group" aria-label="Sequência">${ks.map((y) => `<button data-k="${y}" aria-pressed="${y === k}">${METRICS[y]} <b>${s[y]}</b></button>`).join("")}</div><div class="st-f">${b.level ? medal(k, b.level, 140) : locked(k, 1, 140)}</div><h2><b>${n}</b>${n === 1 ? "dia seguido" : "dias seguidos"}</h2><p>${n ? (on ? "O dia de hoje já conta. Boa!" : "Regista hoje para não a perderes.") : "Regista hoje e a sequência começa."}${k === "ex" ? " Nos dias de descanso, uma caminhada leve ou ioga também conta." : ""}</p>
    <div class="st-w">${DOW.map((w, i) => { const y = shift(m, i), ok = d.includes(y); return `<span class="${ok ? "on" : ""} ${y === iso() ? "now" : ""}">${w}<i>${ok ? ic("check", 15) : parse(y).getDate()}</i></span>`; }).join("")}</div>
    ${goal ? `<div class="won-n"><span>${medal(k, nx + 1, 46)}</span><p>A seguir: <b>${b.titles[nx]}</b>${bar(n / goal, "#ffd45c", "Progresso")}<small>${goal - n === 1 ? "Falta 1 dia" : `Faltam ${goal - n} dias`}. O teu recorde é ${b.value}.</small></p></div>` : `<p>O teu recorde é ${b.value} dias.</p>`}<button class="btn white" data-close>Continuar</button>`, { full: true, cls: `streak k-${k}`, label: `Sequência: ${METRICS[k]}` });
  x.el.addEventListener("click", (e) => { const t = e.target.closest("[data-k]"); if (t && t.dataset.k !== k) { x.el.remove(); streakSheet(t.dataset.k); } if (e.target.closest("[data-sh]")) { const c = cards(); x.close(); setTimeout(() => openShare(c, c.findIndex((y) => y.id === k)), 230); } });
}
function remindSheet() {
  const r = S.me.remind || {}, no = !("Notification" in window);
  const s = sheet(`<div class="ctr">${em("bell", 56)}<h2>Lembretes de água</h2></div><form><label class="sw"><span><b>Ligar lembretes</b></span><input type="checkbox" name="on" ${r.on ? "checked" : ""}><i></i></label><fieldset class="seg"><legend>De quanto em quanto tempo</legend>${[1, 2, 3].map((h) => `<label><input type="radio" name="every" value="${h}" ${(r.every || 2) === h ? "checked" : ""}><span>${h} h</span></label>`).join("")}</fieldset><label class="fl">Até que horas<input type="time" name="until" value="${String(r.until || 21).padStart(2, "0")}:00" step="3600"></label><p class="note">${no ? "Este browser não mostra notificações. O aviso aparece dentro da app." : "Os avisos funcionam enquanto a app estiver aberta ou em segundo plano. Se a fechares, param."}</p><button class="btn">Guardar</button></form>`, { label: "Lembretes de água" });
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); const f = fields(e.target); busy($(".btn", s.el), async () => { if (f.on && !no && Notification.permission === "default") await Notification.requestPermission(); S.me.remind = { on: !!f.on, every: +f.every, until: parseInt(f.until) || 21 }; mem.set("rem", Date.now()); await store.set(U(), { remind: S.me.remind }, true); s.close(); toast(f.on ? `Aviso a cada ${f.every} h, até às ${S.me.remind.until}h` : "Lembretes desligados"); }); };
}
function remind() {
  const r = S.me?.remind; if (!r?.on) return; const h = new Date().getHours(); if (h < 8 || h >= r.until) return;
  const last = Math.max(mem.get("rem", 0), ...dayLogs(iso()).filter((l) => l.type === "water").map((l) => l.createdAt || 0)); if (Date.now() - last < r.every * 36e5) return;
  if (sumDay(dayLogs(iso())).water >= goals().water) return; mem.set("rem", Date.now());
  const t = "Hora de beber água"; if ("Notification" in window && Notification.permission === "granted") navigator.serviceWorker?.getRegistration().then((g) => g ? g.showNotification(t, { body: "Um copo chega para já.", icon: "icon-192.png", tag: "agua" }) : new Notification(t)); toast(t);
}

function trio() {
  const s = streaks(), b = allBadges(), a = act();
  return `<div class="trio">${(S.me.metrics || Object.keys(METRICS)).map((k) => { const x = b.find((y) => y.key === k), on = a[k].includes(iso()); return `<button data-a="streak" data-k="${k}" class="${on ? "on" : ""}" aria-label="${METRICS[k]}: ${s[k]} dias seguidos${on ? ", hoje já conta" : ""}">${x.level ? medal(k, x.level, 38) : locked(k, 1, 38)}<span><b>${s[k]}</b><small>${METRICS[k]}</small></span></button>`; }).join("")}</div>`;
}
function tip() {
  if (S.day !== iso() || !journal.isReady()) return "";
  const s = streaks(), t = sumDay(dayLogs(iso())), g = goals(), a = act(), last = S.logs.reduce((m, l) => l.date > m ? l.date : m, ""), w = monday(iso()), now = new Date();
  const near = (S.me.metrics || []).map((k) => { const i = SETS[k].steps.findIndex((n) => n > best(a[k])); return { key: k, title: SETS[k].titles[i], left: SETS[k].steps[i] - s[k], done: a[k].includes(iso()) }; }).find((x) => x.left === 1 && !x.done);
  const c = coach({ goal: S.me.goal, streaks: s, hour: now.getHours(), kcal: t.kcal, target: g.kcal, protein: t.p, proteinTarget: g.p, gap: last ? daysBetween(last, iso()) - 1 : 0, trains: new Set(S.logs.filter((l) => l.type === "ex" && l.date >= w).map((l) => l.date)).size, near, seed: now.getDate() * 3 + Math.floor(now.getHours() / 6) });
  return `<div class="coach"><img src="${mascot}" alt="" width="54"><p>${esc(c.t)}</p></div>`;
}

/* ---------- Grupos ---------- */
const gRow = (g, mine) => { const c = cat(g.cat); return `<button class="card grp" data-a="group" data-id="${g.id}"><span class="gi">${em(c[1], 34)}</span><span class="gx"><b>${esc(g.name)}</b><small>${mine && g.last ? `${first(g.last.name)}: ${esc(g.last.text)}` : `${g.members.length} ${g.members.length === 1 ? "pessoa" : "pessoas"}${g.challenge ? `, desafio de ${CHALLENGES[g.challenge.type][0].toLowerCase()}` : ""}`}</small></span>${g.visibility === "private" ? ic("lock", 16) : ic("next", 16)}</button>`; };
let pub = null, pubAt = 0;
function grupos() {
  const c = S.groups.filter((g) => g.ownerId === uid()).length;
  return `<header class="ph"><h1>Grupos</h1><button class="btn sm" data-a="newgroup">${ic("plus", 16)} Criar</button></header>
  ${S.groups.length ? `<section><div class="sh"><h2>Os teus grupos</h2><small>${S.groups.length} de 10</small></div>${S.groups.map((g) => gRow(g, 1)).join("")}</section>` : `<section class="card none"><img src="${mascot}" alt="" width="110"><h2>Ainda não estás em nenhum grupo</h2><p>Entra num aqui em baixo ou cria um para os teus amigos. Podes criar ${2 - c} e entrar em 8.</p></section>`}
  <button class="card code" data-a="code">${em("key", 32)}<span><b>Tens um código de convite?</b><small>Entra num grupo privado</small></span>${ic("next", 16)}</button>
  <section><div class="sh"><h2>Descobrir</h2></div><div class="chips scroll"><button data-a="cat" data-c="" aria-pressed="${!filter}">Todos</button>${CATS.map(([n]) => `<button data-a="cat" data-c="${n}" aria-pressed="${filter === n}">${n}</button>`).join("")}</div><div id="disc"></div></section>`;
}
async function discover(force) {
  if (!pub || force || Date.now() - pubAt > 3e5) try { pubAt = Date.now(); pub = await store.list("groups", { where: [["visibility", "==", "public"]], limit: 30 }); } catch (e) { const d = $("#disc"); if (d) d.innerHTML = `<p class="empty">${message(e)}</p>`; return; }
  const d = $("#disc"); if (!d) return;
  const l = pub.filter((g) => !g.members.includes(uid()) && !S.groups.some((x) => x.id === g.id) && (!filter || g.cat === filter));
  d.innerHTML = l.map((g) => gRow(g)).join("") || `<p class="empty">Sem grupos públicos ${filter ? "nesta categoria" : "novos"}. Cria o primeiro.</p>`;
}
const canJoin = () => { if (S.groups.length >= 10) throw oops("Já estás em 10 grupos. Sai de um para entrares noutro."); if (S.groups.filter((g) => g.ownerId !== uid()).length >= 8) throw oops("Podes entrar em 8 grupos de outras pessoas. Sai de um primeiro."); };
async function join(id) { canJoin(); await store.update(`groups/${id}`, { members: store.union(uid()) }); pub = null; }
function groupForm(g) {
  const s = sheet(`${top(g ? "Definições do grupo" : "Criar grupo")}<form><label class="fl">Nome<input name="name" maxlength="40" required value="${esc(g?.name)}" placeholder="Corrida das quartas"></label><label class="fl">Descrição<textarea name="desc" maxlength="160" rows="2" placeholder="Uma frase sobre o grupo">${esc(g?.desc)}</textarea></label>
    <fieldset class="exg"><legend>Categoria</legend>${CATS.map(([n, e], i) => `<label>${em(e, 30)}<input type="radio" name="cat" value="${n}" ${(g ? g.cat === n : !i) ? "checked" : ""}><span>${n}</span></label>`).join("")}</fieldset>
    ${g ? "" : '<fieldset class="seg"><legend>Quem pode entrar</legend><label><input type="radio" name="visibility" value="public" checked><span>Qualquer pessoa</span></label><label><input type="radio" name="visibility" value="private"><span>Só com código</span></label></fieldset>'}
    <fieldset class="seg"><legend>Quem pode escrever</legend><label><input type="radio" name="post" value="all" ${g?.post !== "owner" ? "checked" : ""}><span>Todos</span></label><label><input type="radio" name="post" value="owner" ${g?.post === "owner" ? "checked" : ""}><span>Só eu</span></label></fieldset>
    <div class="row2"><label class="fl">Desafio da semana<select name="type"><option value="">Sem desafio</option>${Object.entries(CHALLENGES).map(([k, c]) => `<option value="${k}" ${(g ? g.challenge?.type : "steps") === k ? "selected" : ""}>${c[0]}</option>`).join("")}</select></label><label class="fl">Meta por pessoa<input name="goal" inputmode="numeric" value="${g?.challenge?.goal || 70000}"></label></div>
    <button class="btn">${g ? "Guardar" : "Criar grupo"}</button>${g ? '<button type="button" class="btn ghost red" data-kill>Apagar grupo</button>' : ""}</form>`, { full: true, label: g ? "Definições do grupo" : "Criar grupo" });
  const f = $("form", s.el); f.type.onchange = () => { if (f.type.value) f.goal.value = CHALLENGES[f.type.value][2]; };
  f.onsubmit = (e) => { e.preventDefault(); busy($(".btn", f), async () => {
    const d = fields(f), goal = Math.round(+d.goal.replace(/\s/g, "")); if (d.name.trim().length < 3) throw oops("Dá um nome com pelo menos 3 letras."); if (d.type && !(goal > 0 && goal <= 1e6)) throw oops("Escreve uma meta em números.");
    const data = { name: clean(d.name.trim()), desc: clean(d.desc.trim()), cat: d.cat, post: d.post, challenge: d.type ? { type: d.type, goal } : null };
    if (g) { await store.update(`groups/${g.id}`, data); s.close(); return toast("Alterações guardadas"); }
    if (S.groups.filter((x) => x.ownerId === uid()).length >= 2) throw oops("Já criaste 2 grupos, que é o máximo."); if (S.groups.length >= 10) throw oops("Já estás em 10 grupos, que é o máximo.");
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
    const id = await store.add("groups", { ...data, visibility: d.visibility, code, ownerId: uid(), members: [uid()], createdAt: store.now() }); await store.set(`codes/${code}`, { groupId: id, name: data.name, ownerId: uid() }); s.close(); toast(`Grupo criado. Código: ${code}`);
  }); };
  const k = $("[data-kill]", s.el); if (k) k.onclick = async () => { if (!(await ask("Apagar este grupo?", "As mensagens e o desafio desaparecem para toda a gente. Não dá para recuperar.", "Apagar grupo"))) return; busy(k, async () => { for (const sub of ["messages", "progress"]) if (sub === "messages") await store.delMany((await store.list(`groups/${g.id}/${sub}`)).map((m) => `groups/${g.id}/${sub}/${m.id}`)); if (g.code) await store.del(`codes/${g.code}`).catch(() => {}); await store.del(`groups/${g.id}`); $$("dialog").forEach((d) => { d.close(); d.remove(); }); toast("Grupo apagado"); }); };
}
function codeSheet() {
  const s = sheet(`<div class="ctr">${em("key", 56)}<h2>Entrar com código</h2><p class="soft">Pede o código de 6 letras a quem criou o grupo.</p></div><form><label class="huge"><input name="v" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="ABC234" aria-label="Código"></label><button class="btn">Entrar no grupo</button></form>`, { label: "Entrar com código" });
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); busy($(".btn", s.el), async () => { const c = e.target.v.value.trim().toUpperCase(); if (c.length !== 6) throw oops("O código tem 6 letras ou números."); const r = await store.get(`codes/${c}`); if (!r) throw oops("Esse código não existe."); await join(r.groupId); s.close(); toast(`Entraste em ${r.name}`); }); };
}
function groupSheet(id) {
  let g = S.groups.find((x) => x.id === id) || pub?.find((x) => x.id === id); if (!g) return;
  const mine = () => g.members.includes(uid()), c = cat(g.cat), own = g.ownerId === uid(); const un = []; let prog = [], chat;
  const s = sheet(`${top(esc(g.name), mine() ? `<button class="rb" data-menu aria-label="Opções do grupo">${ic("dots")}</button>` : "")}<div class="gh">${em(c[1], 54)}<p>${esc(g.desc || "Sem descrição.")}</p><small>${esc(g.cat || "Geral")}, ${g.members.length} ${g.members.length === 1 ? "pessoa" : "pessoas"}</small></div><div class="ld"></div>${mine() ? '<div class="chat"></div>' : '<button class="btn" data-join>Entrar no grupo</button>'}`, { full: true, cls: mine() ? "has-chat" : "", label: g.name, onClose: () => { un.forEach((f) => f()); chat?.(); } });
  const board = () => {
    if (!g.challenge) return ($(".ld", s.el).innerHTML = ""); const [n, u, , ] = CHALLENGES[g.challenge.type], w = monday(iso());
    const r = g.members.map((m) => { const p = prog.find((x) => x.id === m); return { id: m, name: m === uid() ? "Tu" : p?.name || S.profiles[m]?.name || "Alguém", v: p?.week === w ? p.value : 0 }; }).sort((a, b) => b.v - a.v);
    $(".ld", s.el).innerHTML = `<section class="card lead"><div class="c-h">${em("trophy", 30)}<h3>${n} esta semana</h3><b>${num(g.challenge.goal)} <small>${u}</small></b></div>${mine() ? `<ol>${r.slice(0, 5).map((x, i) => `<li class="${x.id === uid() ? "me" : ""}">${i < 3 && x.v ? em(`m${i + 1}`, 26) : `<i>${i + 1}</i>`}<span>${esc(x.name)}</span>${bar(x.v / g.challenge.goal, "#12b85a", x.name)}<b>${num(x.v, 1)}</b></li>`).join("")}</ol>` : '<p class="soft">Entra no grupo para veres a classificação.</p>'}<small class="soft">Recomeça à segunda-feira.</small></section>`;
  };
  board(); people(g.members).then(board);
  if (mine()) { un.push(store.watch(`groups/${id}/progress`, {}, (r) => { prog = r; board(); })); chat = chatBox($(".chat", s.el), `groups/${id}`, () => own, g.post === "owner" && !own); }
  const j = $("[data-join]", s.el); if (j) j.onclick = () => busy(j, async () => { await join(id); s.close(); toast(`Entraste em ${g.name}`); setTimeout(() => groupSheet(id), 400); });
  const m = $("[data-menu]", s.el); if (m) m.onclick = () => {
    const o = sheet(`<h2>${esc(g.name)}</h2>${g.code ? `<button class="mi" data-c>${ic("copy")}Copiar código: <b>${g.code}</b></button>` : ""}<button class="mi" data-share>${ic("share")}Convidar amigos</button><button class="mi" data-mem>${ic("groups")}Ver membros</button>${own ? `<button class="mi" data-set>${ic("gear")}Definições do grupo</button>` : `<button class="mi red" data-leave>${ic("logout")}Sair do grupo</button>`}`, { label: "Opções do grupo" });
    o.el.addEventListener("click", async (e) => { const b = e.target.closest("button"); if (!b) return;
      if ("c" in b.dataset) { await navigator.clipboard?.writeText(g.code).catch(() => {}); toast("Código copiado"); o.close(); }
      if ("share" in b.dataset) { const text = `Entra no meu grupo "${g.name}" na FitUpTogether.${g.code ? ` Código: ${g.code}` : ""}`, url = location.origin + location.pathname; if (navigator.share) navigator.share({ text, url }).catch(() => {}); else { await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => {}); toast("Convite copiado"); } o.close(); }
      if ("set" in b.dataset) { o.close(); s.close(); setTimeout(() => groupForm(S.groups.find((x) => x.id === id) || g), 220); }
      if ("mem" in b.dataset) { o.close(); members(g, own); }
      if ("leave" in b.dataset) { o.close(); if (await ask("Sair do grupo?", "Deixas de ver as mensagens. Podes voltar a entrar mais tarde.", "Sair")) { await store.del(`groups/${id}/progress/${uid()}`).catch(() => {}); await save(store.update(`groups/${id}`, { members: store.remove(uid()) })); delete S["p" + id]; pub = null; s.close(); } } });
  };
}
async function members(g, own) {
  await people(g.members);
  const s = sheet(`<h2>Membros</h2><ul class="ent">${g.members.map((m) => `<li>${avatar(S.profiles[m], 40)}<span><b>${esc(S.profiles[m]?.name || "Alguém")}${m === uid() ? " (tu)" : ""}</b><small>${m === g.ownerId ? "Criou o grupo" : S.profiles[m]?.username ? `@${esc(S.profiles[m].username)}` : ""}</small></span>${m !== uid() ? `${own ? `<button class="rb s" data-kick="${m}" aria-label="Tirar do grupo">${ic("x", 15)}</button>` : ""}<button class="rb s g" data-inv="${m}" aria-label="Pedir amizade">${ic("user-plus", 16)}</button>` : ""}</li>`).join("")}</ul>`, { label: "Membros" });
  s.el.addEventListener("click", async (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.inv) busy(b, () => befriend(b.dataset.inv)); if (b.dataset.kick && await ask("Tirar esta pessoa do grupo?", "Pode voltar a entrar se o grupo for público ou se tiver o código.", "Tirar")) { await save(store.update(`groups/${g.id}`, { members: store.remove(b.dataset.kick) })); b.closest("li").remove(); } });
}
/** Conversa usada nos grupos e entre amigos. */
function chatBox(el, path, canDelete, closed) {
  let msgs = [], lastSent = 0;
  el.innerHTML = `<div class="msgs" aria-live="polite"></div>${closed ? '<p class="empty">Só quem criou o grupo pode escrever.</p>' : `<form class="say"><input name="t" maxlength="500" autocomplete="off" placeholder="Escreve uma mensagem" aria-label="Mensagem"><button aria-label="Enviar">${ic("send")}</button></form>`}`;
  const box = $(".msgs", el); let first1 = true;
  const off = store.watch(`${path}/messages`, { order: ["createdAt", "desc"], limit: 30 }, (r) => {
    msgs = r.reverse(); box.innerHTML = msgs.map((m, i) => { const me = m.uid === uid(), same = msgs[i - 1]?.uid === m.uid; return `<button class="msg ${me ? "me" : ""} ${same ? "same" : ""}" data-m="${m.id}">${!me && !same ? `<b>${esc(m.name || m.user || "Alguém")}</b>` : ""}<span>${esc(m.text)}</span><small>${clock(m.createdAt)}</small></button>`; }).join("") || '<p class="empty">Ainda ninguém escreveu. Diz olá!</p>';
    const sc = el.closest(".sheet-in"); if (first1 || sc.scrollHeight - sc.scrollTop - sc.clientHeight < 260) sc.scrollTo({ top: first1 ? 0 : 1e6 }); if (first1 && msgs.length && path.startsWith("friend")) sc.scrollTo(0, 1e6); first1 = false;
  }, (e) => { box.innerHTML = `<p class="empty">${message(e)}</p>`; });
  box.onclick = (e) => { const m = msgs.find((x) => x.id === e.target.closest("[data-m]")?.dataset.m); if (!m) return; const me = m.uid === uid(), del = me || canDelete();
    const o = sheet(`<h2>Mensagem</h2><p class="soft">${esc(m.text)}</p>${del ? `<button class="mi red" data-d>${ic("trash")}Apagar mensagem</button>` : ""}${me ? "" : `<button class="mi" data-r>${ic("flag")}Denunciar mensagem</button>`}`, { label: "Mensagem" });
    o.el.addEventListener("click", (x) => { if (x.target.closest("[data-d]")) { save(store.del(`${path}/messages/${m.id}`)); o.close(); } if (x.target.closest("[data-r]")) { save(store.add("reports", { by: uid(), path: `${path}/messages/${m.id}`, text: m.text, createdAt: store.now() })); o.close(); toast("Obrigado. Vamos ver esta mensagem."); } }); };
  const f = $("form", el); if (f) f.onsubmit = async (e) => { e.preventDefault(); const t = clean(f.t.value.trim()); if (!t) return; if (Date.now() - lastSent < 1500) return toast("Calma, espera um segundo entre mensagens."); lastSent = Date.now(); f.t.value = "";
    try { await store.limited("msg", uid(), [[`${path}/messages/${store.newId()}`, { uid: uid(), name: S.me.name, text: t, createdAt: store.now() }]]); const f0 = S.friends.find((x) => path === `friendships/${x.id}`); store.update(path, { last: { text: t.slice(0, 80), name: S.me.name, at: Date.now() }, ...(f0 ? chatNext(f0, uid()) : {}) }).catch(console.warn);
      if (!f0 && S.me.talk?.day !== iso()) { S.me.talk = { n: (S.me.talk?.n || 0) + 1, day: iso() }; store.set(U(), { talk: S.me.talk }, true).catch(console.warn); checkMedals(); } el.closest(".sheet-in").scrollTo({ top: 1e6, behavior: "smooth" }); }
    catch (x) { f.t.value = t; toast(x.code === "permission-denied" ? "A mensagem não seguiu. Espera um segundo e tenta outra vez." : message(x), "bad"); } };
  return off;
}

/* ---------- Amigos ---------- */
const other = (f) => f.uids.find((u) => u !== uid());
function amigos() {
  const acc = S.friends.filter((f) => f.status === "accepted"), inn = S.friends.filter((f) => f.status === "pending" && f.from !== uid()), out = S.friends.filter((f) => f.status === "pending" && f.from === uid());
  const P = (f) => S.profiles[other(f)] || { name: "…" }, mx = (p) => Math.max(0, ...Object.values(p.streaks || {}));
  const rank = [...acc.map((f) => ({ p: P(f), n: mx(P(f)) })), { p: S.me, n: topStreak(), me: 1 }].sort((a, b) => b.n - a.n).slice(0, 3);
  return `<header class="ph"><h1>Amigos</h1></header><form class="search big" data-f="friend"><b>@</b><input name="u" placeholder="Procura pelo @ da pessoa" aria-label="Procurar amigo pelo @" autocapitalize="none" autocomplete="off" spellcheck="false"><button class="btn sm">Pedir</button></form>
  ${inn.length ? `<section><div class="sh"><h2>Pedidos</h2></div>${inn.map((f) => `<article class="card fri">${avatar(P(f), 46)}<span class="gx"><b>${esc(P(f).name)}</b><small>@${esc(P(f).username)} quer ser teu amigo</small></span><button class="btn sm" data-a="acc" data-id="${f.id}">Aceitar</button><button class="rb s" data-a="rej" data-id="${f.id}" aria-label="Recusar">${ic("x", 15)}</button></article>`).join("")}</section>` : ""}
  ${acc.length ? `<section class="card pod"><h2>Quem vai à frente</h2><div>${[1, 0, 2].filter((i) => rank[i]).map((i) => `<p class="p${i + 1}">${avatar(rank[i].p, i ? 50 : 62)}<b>${rank[i].me ? "Tu" : first(rank[i].p.name)}</b><span>${em("fire", 18)}${rank[i].n}</span></p>`).join("")}</div></section>
  <section><div class="sh"><h2>Conversas</h2><small>${acc.length}</small></div>${acc.map((f) => `<button class="card fri" data-a="talk" data-id="${f.id}">${avatar(P(f), 46)}<span class="gx"><b>${esc(P(f).name)}</b><small>${f.last ? esc(f.last.text) : `@${esc(P(f).username)}`}</small></span>${chatRun(f) ? `<span class="fl-n" aria-label="${chatRun(f)} dias seguidos a falar">${medal("chat", runLevel(chatRun(f)), 28)}${chatRun(f)}</span>` : ic("next", 16)}</button>`).join("")}</section>` : `<section class="card none"><img src="${mascot}" alt="" width="110"><h2>Treinar com amigos ajuda</h2><p>Partilha o teu @ para te encontrarem: <b>@${esc(S.me.username)}</b></p><button class="btn pale" data-a="invite">${ic("share", 18)} Convidar alguém</button></section>`}
  ${out.length ? `<section><div class="sh"><h2>À espera de resposta</h2></div>${out.map((f) => `<article class="card fri">${avatar(P(f), 46)}<span class="gx"><b>${esc(P(f).name)}</b><small>@${esc(P(f).username)}</small></span><button class="link" data-a="rej" data-id="${f.id}">Cancelar</button></article>`).join("")}</section>` : ""}`;
}
async function befriend(o) {
  if (o === uid()) throw oops("Esse @ é o teu."); const uids = [uid(), o].sort(), id = uids.join("_"), ex = S.friends.find((f) => f.id === id);
  if (ex) { if (ex.status === "accepted") throw oops("Já são amigos."); if (ex.from === uid()) throw oops("Já enviaste este pedido."); await store.update(`friendships/${id}`, { status: "accepted" }); return toast("Agora são amigos"); }
  await store.set(`friendships/${id}`, { uids, from: uid(), status: "pending", createdAt: store.now() }); toast("Pedido enviado");
}
function talk(id) {
  const f = S.friends.find((x) => x.id === id), p = S.profiles[other(f)] || {}; let off;
  const s = sheet(`${top(esc(p.name), `<button class="rb" data-un aria-label="Opções">${ic("dots")}</button>`)}${tray(p.medals, 32)}<button class="runc" data-run>${medal("chat", runLevel(chatRun(f)), 40)}<span><b>${chatRun(f) ? `${chatRun(f)} ${chatRun(f) === 1 ? "dia" : "dias"} seguidos a falar`.replace("1 dia seguidos", "1 dia") : "Comecem uma sequência"}</b><small>Conta quando os dois escrevem no mesmo dia</small></span>${ic("share", 18)}</button><div class="vs">${Object.keys(METRICS).map((k) => `<div>${medal(k, Math.max(1, p.medals?.[k] || 1), 30)}<p><b>${streaks()[k]}</b> tu</p><p><b>${p.streaks?.[k] || 0}</b> ${first(p.name)}</p></div>`).join("")}</div><div class="chat"></div>`, { full: true, cls: "has-chat", label: `Conversa com ${p.name}`, onClose: () => off?.() });
  off = chatBox($(".chat", s.el), `friendships/${id}`, () => false);
  $("[data-run]", s.el).onclick = () => { const c = cards(), i = c.findIndex((x) => x.id === `c-${id}`); i < 0 ? toast("Quando os dois escreverem no mesmo dia, já podes partilhar.") : openShare(c, i); };
  $("[data-un]", s.el).onclick = async () => { if (await ask(`Deixar de ser amigo de ${p.name}?`, "A conversa deixa de aparecer para os dois.", "Remover amigo")) { save(store.del(`friendships/${id}`)); s.close(); } };
}

/* ---------- Atividade ---------- */
const STATS = { kcal: ["Calorias", "kcal", "#12b85a", (t) => t.kcal, () => goals().kcal], water: ["Água", "L", "#1f8fff", (t) => t.water / 1000, () => goals().water / 1000], min: ["Treino", "min", "#ff8a1f", (t) => t.min, () => 30], steps: ["Passos", "", "#e8508b", (t) => t.steps, () => goals().steps] };
let wk = 0;
const hex = (b, i) => { const n = b.steps[b.level]; return `<button class="hex" data-a="badge" data-i="${i}" aria-label="${b.name}: ${b.level ? b.titles[b.level - 1] : "por ganhar"}">${b.level ? medal(b.key, b.level, 66) : locked(b.key, 1, 66)}<b>${b.level ? b.titles[b.level - 1] : b.name}</b>${n ? bar(b.value / n, "#c8f560", `${num(b.value)} de ${num(n)}`) : ""}<small>${n ? `${num(Math.min(b.value, n))} de ${num(n)}` : "Completa"}</small></button>`; };
const allBadges = () => badges({ act: act(), totals: sumDay(S.logs), friends: S.friends.filter((f) => f.status === "accepted").length, groups: S.groups.length, chat: Math.max(0, ...S.friends.map((f) => f.best || 0)), talk: S.me.talk?.n || 0 });
function atividade() {
  const [n, u, col, get, goal] = STATS[stat], m = shift(monday(iso()), wk * 7), days = DOW.map((_, i) => shift(m, i)), vals = days.map((d) => get(sumDay(dayLogs(d)))), g = goal(), mx = Math.max(g * 1.15, ...vals) || 1, past = days.map((d, i) => [d, vals[i]]).filter(([d, v]) => d <= iso() && v > 0), avg = past.length ? past.reduce((a, x) => a + x[1], 0) / past.length : 0, dec = stat === "water" ? 1 : 0;
  const wL = S.logs.filter((l) => l.type === "weight").sort((a, b) => a.date < b.date ? -1 : 1), t = sumDay(S.logs.filter((l) => l.date >= days[0] && l.date <= days[6]));
  const hist = [...new Set(S.logs.map((l) => l.date))].sort().reverse().slice(0, 10);
  return `<header class="ph"><h1>Atividade</h1><button class="flame" data-a="streak">${em("fire", 24)}<b>${topStreak()}</b></button></header>
  <section class="card chart"><div class="chips scroll">${Object.entries(STATS).map(([k, s]) => `<button data-a="stat" data-k="${k}" aria-pressed="${k === stat}">${s[0]}</button>`).join("")}</div>
    <div class="ch-h"><p><b>${num(avg, dec)}</b> ${u}<small>Média por dia</small></p><p class="r">Meta <b>${num(g, dec)}</b> ${u}</p></div>
    <div class="bars" role="img" aria-label="${n} por dia: ${days.map((d, i) => `${when(d)} ${num(vals[i], dec)} ${u}`).join(", ")}"><span class="goal" style="bottom:${(g / mx) * 100}%"></span>${days.map((d, i) => `<div class="${d === iso() ? "now" : ""}"><span><em>${vals[i] ? (vals[i] >= 1e4 ? `${num(vals[i] / 1000, 1)}k` : num(vals[i], dec)) : ""}</em><i style="height:${Math.max(vals[i] ? 3 : 1.5, (vals[i] / mx) * 100)}%;background:${vals[i] ? col : "#dfe7e1"};opacity:${d === iso() || !vals[i] ? 1 : 0.55}"></i></span><b>${DOW[i]}</b></div>`).join("")}</div>
    <div class="wknav"><button class="rb s" data-a="week" data-n="-1" aria-label="Semana anterior">${ic("back", 15)}</button><span>${wk === 0 ? "Esta semana" : wk === -1 ? "Semana passada" : `${parse(days[0]).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })} a ${parse(days[6]).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })}`}</span><button class="rb s" data-a="week" data-n="1" aria-label="Semana seguinte" ${wk ? "" : "disabled"}>${ic("next", 15)}</button></div></section>
  <div class="tot"><div class="card">${em("watch", 28)}<b>${num(t.min)}</b><small>minutos</small></div><div class="card">${em("run", 28)}<b>${num(t.km, 1)}</b><small>km</small></div><div class="card">${em("shoe", 28)}<b>${num(t.steps)}</b><small>passos</small></div><div class="card">${em("drop", 28)}<b>${num(t.water / 1000, 1)}</b><small>litros</small></div></div>
  <section><div class="sh"><h2>Insígnias</h2><small>${allBadges().reduce((a, x) => a + x.level, 0)} de ${allBadges().reduce((a, x) => a + x.steps.length, 0)}</small></div><div class="card hexs">${allBadges().map(hex).join("")}</div></section>
  <section class="card wchart"><div class="c-h">${em("scale", 30)}<h2>Peso</h2><button class="btn pale sm" data-a="weight">${ic("plus", 15)} Registar</button></div>${line(wL)}</section>
  <section><div class="sh"><h2>Histórico</h2></div>${hist.length ? hist.map((d) => { const x = sumDay(dayLogs(d)); return `<button class="card his" data-a="hist" data-d="${d}"><span class="gx"><b>${when(d)}</b><small>${[x.kcal && `${num(x.kcal)} kcal`, x.water && `${num(x.water / 1000, 1)} L`, x.min && `${x.min} min`, x.steps && `${num(x.steps)} passos`].filter(Boolean).join(", ") || "Peso registado"}</small></span>${ic("next", 16)}</button>`; }).join("") : '<p class="empty">O que registares aparece aqui, dia a dia.</p>'}</section>`;
}
function line(w) {
  if (w.length < 2) return `<p class="empty">${w.length ? `Primeiro registo: ${num(w[0].kg, 1)} kg. Com o segundo já aparece o gráfico.` : "Regista o peso duas vezes para veres a evolução."}</p>`;
  const l = w.slice(-20), a = Math.min(...l.map((x) => x.kg)) - 0.6, b = Math.max(...l.map((x) => x.kg)) + 0.6, span = Math.max(1, daysBetween(l[0].date, l.at(-1).date)), X = (x) => 8 + (daysBetween(l[0].date, x.date) / span) * 304, Y = (x) => 100 - ((x.kg - a) / (b - a)) * 84, p = l.map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(x).toFixed(1)}`).join(""), diff = l.at(-1).kg - l[0].kg;
  return `<svg class="ln" viewBox="0 0 320 112" role="img" aria-label="Peso de ${num(l[0].kg, 1)} para ${num(l.at(-1).kg, 1)} quilos"><path d="${p}L${X(l.at(-1))} 112L8 112Z" fill="#12b85a" opacity=".1"/><path d="${p}" fill="none" stroke="#12b85a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${l.map((x) => `<circle cx="${X(x)}" cy="${Y(x)}" r="4.5" fill="#fff" stroke="#12b85a" stroke-width="3"/>`).join("")}</svg><p class="lnf"><span>${num(l[0].kg, 1)} kg</span><b>${diff > 0 ? "+" : diff < 0 ? "−" : ""}${num(Math.abs(diff), 1)} kg</b><span>${num(l.at(-1).kg, 1)} kg</span></p>`;
}

/* ---------- Perfil ---------- */
function perfil() {
  const b = allBadges().reduce((a, x) => a + x.level, 0), days = new Set(S.logs.map((l) => l.date)).size, g = goals(), left = trialLeft(S.sub), a = act(), mt = S.me.metrics || Object.keys(METRICS);
  const plan = !S.sub || S.sub.plan === "cancelled" ? "Cancelado" : left !== null && left > 0 ? `Experiência grátis, faltam ${left} ${left === 1 ? "dia" : "dias"}` : `Mensal, ${PRICE}`;
  return `<section class="pf"><button class="rb dark" data-a="edit" aria-label="Editar perfil">${ic("edit", 18)}</button><i>${avatar(S.me, 92)}</i><h1>${esc(S.me.name)}</h1><p>@${esc(S.me.username)}</p><dl><div>${em("fire", 26)}<dd>${topStreak()}</dd><dt>seguidos</dt></div><div>${em("m1", 26)}<dd>${b}</dd><dt>insígnias</dt></div><div>${em("cal", 26)}<dd>${days}</dd><dt>dias ativos</dt></div></dl>${tray(Object.fromEntries(allBadges().map((x) => [x.key, x.level])), 34)}<button class="btn lime sm" data-a="share">${ic("share", 18)} Partilhar progresso</button></section>
  <button class="card keep" data-a="streak"><span><b>${topStreak() ? "Continua assim" : "Começa hoje"}</b><small>${mt.map((k) => `${METRICS[k]}: recorde ${best(a[k])}`).join("<br>")}</small></span>${em("trophy", 84)}</button>
  <section><div class="sh"><h2>As tuas metas</h2><button class="link" data-a="goals">Mudar</button></div><div class="card gl"><p>${em("target", 28)}<b>${num(g.kcal)}</b><small>kcal</small></p><p>${em("meat", 28)}<b>${g.p} g</b><small>proteína</small></p><p>${em("drop", 28)}<b>${num(g.water / 1000, 2)} L</b><small>água</small></p><p>${em("shoe", 28)}<b>${num(g.steps)}</b><small>passos</small></p></div><p class="fine l">Estimativas feitas a partir dos teus dados.</p></section>
  <section class="menu"><button data-a="body">${em("scale", 28)}<span><b>Corpo e objetivo</b><small>${num(S.me.height)} cm, ${num(S.me.weight, 1)} kg, ${GOALS[S.me.goal]?.[0].toLowerCase() || ""}</small></span>${ic("next", 16)}</button>
  <button data-a="remind">${em("bell", 28)}<span><b>Lembretes de água</b><small>${S.me.remind?.on ? `A cada ${S.me.remind.every} h, até às ${S.me.remind.until}h` : "Desligados"}</small></span>${ic("next", 16)}</button>
  <button data-a="sub">${em("star", 28)}<span><b>Assinatura</b><small>${plan}</small></span>${ic("next", 16)}</button>
  <button data-a="install">${em("gift", 28)}<span><b>Pôr no ecrã inicial</b><small>Abre como uma app normal</small></span>${ic("next", 16)}</button>
  <button data-a="invite">${em("wave", 28)}<span><b>Convidar amigos</b><small>Partilha a app e o teu @</small></span>${ic("next", 16)}</button>
  <button data-a="data">${em("lock", 28)}<span><b>Dados e privacidade</b><small>Descarregar ou apagar tudo</small></span>${ic("next", 16)}</button></section>
  <button class="btn ghost" data-a="out">Sair da conta</button>${store.demo ? '<p class="demo-tag">Modo demonstração. Nada disto é guardado.</p>' : ""}`;
}
const upd = async (d) => { Object.assign(S.me, d); draw(); await store.set(U(), d, true); publish(); };
function editSheet() {
  const s = sheet(`<h2>Editar perfil</h2><form><label class="fl">Nome<input name="name" maxlength="40" value="${esc(S.me.name)}"></label><div class="fixed-at"></div><fieldset class="cols"><legend>Cor do perfil</legend>${COLORS.map((c, i) => `<label style="--c:${c}"><input type="radio" name="color" value="${c}" aria-label="Cor ${i + 1}" ${(S.me.color || COLORS[0]) === c ? "checked" : ""}><i></i></label>`).join("")}</fieldset><button class="btn">Guardar</button></form>`, { label: "Editar perfil" });
  const at = () => { const t = handleFree(S.me.handleAt); $(".fixed-at", s.el).innerHTML = `<span><b>@${esc(S.me.username)}</b><small>${t ? `Podes voltar a trocar a ${dayText(t)}.` : "É com ele que os teus amigos te adicionam."}</small></span>${t ? ic("lock", 18) : '<button type="button" class="btn pale sm" data-at>Trocar</button>'}`; const b = $("[data-at]", s.el); if (b) b.onclick = () => handleSheet(at); };
  at();
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); const f = fields(e.target); busy($(".btn", s.el), async () => { const n = f.name.trim(); if (n.length < 2) throw oops("O nome precisa de pelo menos 2 letras."); await upd({ name: n, color: f.color }); s.close(); toast("Perfil guardado"); }); };
}
const dayText = (t) => new Date(t).toLocaleDateString("pt-PT", { day: "numeric", month: "long" });
/** Trocar o @. Cada @ só pode ser de uma pessoa, e só se troca uma vez por semana. */
function handleSheet(done) {
  const s = sheet(`<h2>Trocar o @</h2><p class="soft">Agora és @${esc(S.me.username)}. Usa letras, números, ponto ou _.</p><form novalidate><label class="fl">O teu novo @<span class="at"><i>@</i><input name="u" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="o_teu_nome"></span></label><p class="err" role="alert"></p><button class="btn">Trocar</button><button type="button" class="btn ghost" data-close>Cancelar</button></form>`, { label: "Trocar o @" });
  const i = $("[name=u]", s.el), err = $(".err", s.el);
  i.oninput = () => { i.value = handle(i.value); err.textContent = ""; };
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); busy($("form .btn", s.el), async () => {
    const u = handle(i.value), old = S.me.username, no = (m) => { err.textContent = m; };
    if (u.length < 3) return no("O @ precisa de pelo menos 3 letras ou números.");
    if (u === old) return no("Esse já é o teu @.");
    if (!navigator.onLine) return no("Precisas de internet para trocar o @.");
    const taken = async () => { const x = await store.get(`usernames/${u}`); return x && x.uid !== uid(); };
    if (await taken()) return no(`@${u} já é de outra pessoa. Experimenta outro.`);
    if (!(await ask(`Trocar para @${u}?`, `Tens a certeza? Vais ficar com este @ durante ${HANDLE_DAYS} dias e só o podes trocar outra vez a ${dayText(Date.now() + HANDLE_DAYS * 864e5)}. Os teus amigos e grupos ficam iguais, e @${old} fica livre para outra pessoa.`, "Sim, trocar", false))) return;
    try { await store.rename(uid(), old, u); } catch (x) { return no(x.code === "permission-denied" && await taken() ? `@${u} já é de outra pessoa. Experimenta outro.` : message(x)); }
    Object.assign(S.me, { username: u, handleAt: Date.now() }); draw(); publish(); done(); s.close(); toast(`Agora és @${u}`);
  }); };
}
function goalsSheet() {
  const g = goals(), s = sheet(`<h2>As tuas metas</h2><p class="soft">Já vêm calculadas para ti. Ajusta o que quiseres.</p><form><div class="row2"><label class="fl">Calorias<input name="kcal" inputmode="numeric" value="${g.kcal}"></label><label class="fl">Água (ml)<input name="water" inputmode="numeric" value="${g.water}"></label></div><div class="row3"><label class="fl">Proteína<input name="p" inputmode="numeric" value="${g.p}"></label><label class="fl">Hidratos<input name="c" inputmode="numeric" value="${g.c}"></label><label class="fl">Gordura<input name="f" inputmode="numeric" value="${g.f}"></label></div><label class="fl">Passos<input name="steps" inputmode="numeric" value="${g.steps}"></label><button class="btn">Guardar</button><button type="button" class="link" data-auto>Voltar às metas calculadas</button></form>`, { label: "Metas" });
  $("[data-auto]", s.el).onclick = () => { save(upd({ custom: null })); s.close(); toast("Metas calculadas de novo"); };
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(Object.entries(fields(e.target)).map(([k, v]) => [k, Math.round(+v.replace(/\s/g, ""))])); busy($(".btn", s.el), async () => { if (!(f.kcal >= 1200 && f.kcal <= 6000)) throw oops("As calorias têm de ficar entre 1200 e 6000."); if (!(f.water >= 500 && f.water <= 6000)) throw oops("A água tem de ficar entre 500 e 6000 ml."); if (!(f.steps >= 500 && f.steps <= 60000) || ![f.p, f.c, f.f].every((x) => x > 0 && x < 1000)) throw oops("Confirma os passos e os macros."); await upd({ custom: f }); s.close(); toast("Metas guardadas"); }); };
}
function bodySheet() {
  const m = S.me, sel = (n, o, v) => `<select name="${n}">${Object.entries(o).map(([k, x]) => `<option value="${k}" ${k === v ? "selected" : ""}>${x}</option>`).join("")}</select>`, s = sheet(`<h2>Corpo e objetivo</h2><form><div class="row3"><label class="fl">Altura<input name="height" inputmode="numeric" value="${m.height}"></label><label class="fl">Peso<input name="weight" inputmode="decimal" value="${String(m.weight).replace(".", ",")}"></label><label class="fl">Nasceste em<input name="birth" inputmode="numeric" value="${m.birth}"></label></div><label class="fl">Objetivo${sel("goal", Object.fromEntries(Object.entries(GOALS).map(([k, v]) => [k, v[0]])), m.goal)}</label><label class="fl">Como é o teu dia${sel("activity", Object.fromEntries(Object.entries(ACTIVITY).map(([k, v]) => [k, v[1]])), m.activity)}</label><label class="fl">Sexo, para a fórmula${sel("sex", { f: "Feminino", m: "Masculino", "": "Prefiro não dizer" }, m.sex || "")}</label><fieldset class="metrics"><legend>Sequências que contam</legend>${Object.entries(METRICS).map(([k, n]) => `<label class="chk"><input type="checkbox" name="mt" value="${k}" ${(m.metrics || []).includes(k) ? "checked" : ""}><span>${n}</span></label>`).join("")}</fieldset><button class="btn">Guardar e recalcular</button></form>`, { label: "Corpo e objetivo" });
  $("form", s.el).onsubmit = (e) => { e.preventDefault(); const f = fields(e.target), kg = +f.weight.replace(",", "."), metrics = $$("[name=mt]:checked", s.el).map((x) => x.value); busy($(".btn", s.el), async () => { if (!(f.height >= 100 && f.height <= 230 && kg >= 25 && kg <= 300 && f.birth >= 1920 && f.birth <= new Date().getFullYear() - 5)) throw oops("Confirma a altura, o peso e o ano."); if (!metrics.length) throw oops("Escolhe pelo menos uma sequência."); await upd({ height: +f.height, weight: kg, birth: +f.birth, goal: f.goal, activity: f.activity, sex: f.sex, metrics, custom: null }); const n = targets(S.me).note; s.close(); toast(n || "Metas atualizadas"); }); };
}
function subSheet() {
  const c = S.sub?.plan === "cancelled", left = trialLeft(S.sub), s = sheet(`<div class="ctr">${em("star", 56)}<h2>${c ? "Assinatura cancelada" : left !== null && left > 0 ? "Experiência grátis" : "Plano mensal"}</h2><p class="soft">${c ? "Podes voltar a ligar quando quiseres." : left !== null && left > 0 ? `Faltam ${left} ${left === 1 ? "dia" : "dias"}. Depois seriam ${PRICE} por mês.` : `${PRICE} por mês.`} É tudo simulado: ninguém te cobra nada.</p></div><button class="btn ${c ? "" : "ghost red"}" data-x>${c ? "Voltar a ligar" : "Cancelar assinatura"}</button>`, { label: "Assinatura" });
  $("[data-x]", s.el).onclick = async (e) => { const b = e.currentTarget; if (!c && !(await ask("Cancelar a assinatura?", "Neste protótipo continuas a poder usar a app.", "Cancelar assinatura"))) return; busy(b, async () => { const n = { key: KEY, active: true, plan: c ? "month" : "cancelled", createdAt: S.sub?.createdAt || Date.now(), trialEnds: null }; await store.limited("pay", uid(), [[`activations/${uid()}`, n]]); S.sub = n; s.close(); draw(); toast(c ? "Assinatura ligada" : "Assinatura cancelada"); }); };
}
function dataSheet() {
  const s = sheet(`<h2>Dados e privacidade</h2><p class="soft">O peso e a altura são só teus. Os amigos veem o teu nome, o teu @ e as sequências.</p><button class="mi" data-dl>${ic("download")}Descarregar os meus dados</button><a class="mi" href="${PRIVACY}" target="_blank" rel="noopener">${ic("shield")}Política de privacidade</a><button class="mi red" data-rm>${ic("trash")}Apagar a conta e os dados</button>`, { label: "Dados e privacidade" });
  $("[data-dl]", s.el).onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ perfil: S.me, assinatura: S.sub, registos: S.logs }, null, 2)], { type: "application/json" })); a.download = "fituptogether-os-meus-dados.json"; a.click(); toast("Ficheiro descarregado"); };
  $("[data-rm]", s.el).onclick = async () => { if (!(await ask("Apagar a conta?", "O teu perfil, registos, amizades e grupos que criaste desaparecem. Não dá para recuperar.", "Apagar tudo"))) return; s.close(); toast("A apagar…");
    try { const u = uid(), me = S.me, fr = S.friends, gr = S.groups; clearTimeout(pubT); await journal.wipe();
      for (const g of gr) if (g.ownerId === u) { await store.delMany((await store.list(`groups/${g.id}/messages`)).map((m) => `groups/${g.id}/messages/${m.id}`)); if (g.code) await store.del(`codes/${g.code}`).catch(() => {}); await store.del(`groups/${g.id}`); } else { await store.del(`groups/${g.id}/progress/${u}`).catch(() => {}); await store.update(`groups/${g.id}`, { members: store.remove(u) }); }
      await store.delMany([...fr.map((f) => `friendships/${f.id}`), `usernames/${me.username}`, `profiles/${u}`, `activations/${u}`, `users/${u}`]); clearTimeout(pubT); await store.deleteUser(); } catch (e) { toast(message(e), "bad"); } };
}
let installEv; addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEv = e; });
async function install() { if (installEv) { installEv.prompt(); installEv = null; return; } const ios = /iphone|ipad/i.test(navigator.userAgent); sheet(`<div class="ctr"><img src="${mascot}" alt="" width="90"><h2>Pôr no ecrã inicial</h2></div><ol class="how">${(ios ? ["Toca no botão de partilhar do Safari.", "Escolhe “Adicionar ao ecrã principal”.", "Toca em “Adicionar”."] : ["Abre o menu do browser, nos três pontinhos.", "Escolhe “Instalar app” ou “Adicionar ao ecrã principal”.", "Confirma."]).map((x) => `<li>${x}</li>`).join("")}</ol><button class="btn" data-close>Percebi</button>`, { label: "Instalar" }); }

/* ---------- Toques ---------- */
function click(e) {
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; const d = b.dataset;
  ({
    day: () => { S.day = d.d; draw(); }, wk: () => { const n = shift(S.day, +d.n); S.day = n > iso() ? iso() : n; draw(); },
    water: () => { drip(+d.ml > 250); save(log({ type: "water", ml: +d.ml })); const t = sumDay(dayLogs(S.day)).water, g = goals().water; if (t >= g && t - d.ml < g) toast("Meta de água cumprida. Boa!"); else { const w = grew("water"); if (w) toast(`Primeiro copo do dia.${w}`); } },
    unwater: () => { const l = dayLogs(S.day).filter((x) => x.type === "water").sort((a, c) => (c.createdAt || 0) - (a.createdAt || 0))[0]; if (l) journal.remove(l.id); },
    food: () => foodSheet(d.m), scan: () => foodSheet(undefined, true), meal: () => listSheet(MEALS[d.m], dayLogs(S.day).filter((l) => l.type === "food" && (l.meal || "snack") === d.m), d.m),
    ex: exSheet, streak: () => streakSheet(d.k), share: () => openShare(cards()), remind: remindSheet,
    steps: () => { const c = dayLogs(S.day).filter((l) => l.type === "steps"), v = c.reduce((a, l) => a + l.n, 0); numSheet({ title: "Passos", emo: "shoe", label: "passos no dia", value: v || "", max: 100000, text: "Vê o total no telemóvel ou no relógio e escreve-o aqui.", onSave: async (n) => { await Promise.all(c.map((l) => journal.remove(l.id))); await log({ type: "steps", n: Math.round(n) }); toast("Passos guardados"); } }); },
    weight: () => { if (tab === "atividade") S.day = iso(); const c = dayLogs(S.day).filter((l) => l.type === "weight"); numSheet({ title: "Peso", emo: "scale", label: "kg", dec: true, value: num(c[0]?.kg ?? S.me.weight, 1), max: 300, text: "Uma vez por semana chega. O peso muda de dia para dia e é normal.", onSave: async (n) => { if (n < 25) throw oops("Confirma o peso em quilos."); n = Math.round(n * 10) / 10; await Promise.all(c.map((l) => journal.remove(l.id))); await log({ type: "weight", kg: n }); if (S.day === iso()) await upd({ weight: n }); toast("Peso guardado"); } }); },
    group: () => groupSheet(d.id), newgroup: () => groupForm(), code: codeSheet, cat: () => { filter = d.c; draw(); },
    talk: () => talk(d.id), acc: () => busy(b, async () => { await store.update(`friendships/${d.id}`, { status: "accepted" }); toast("Agora são amigos"); }), rej: () => busy(b, () => store.del(`friendships/${d.id}`)),
    invite: async () => { const text = `Treina comigo na FitUpTogether. O meu @ é ${S.me.username}.`, url = location.origin + location.pathname; if (navigator.share) return navigator.share({ text, url }).catch(() => {}); await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => {}); toast("Convite copiado"); },
    stat: () => { stat = d.k; draw(); }, week: () => { wk += +d.n; draw(); }, hist: () => { S.day = d.d; listSheet(when(d.d), dayLogs(d.d)); S.day = iso(); },
    badge: () => { const x = allBadges()[+d.i], q = sheet(`<div class="ctr"><h2>${x.name}</h2><p class="soft">Já tens ${num(x.value)} ${x.unit}.</p></div><div class="lvls">${x.steps.map((n, i) => `<div class="${i < x.level ? "" : "no"}">${i < x.level ? medal(x.key, i + 1, 72) : locked(x.key, i + 1, 72)}<b>${x.titles[i]}</b><small>${num(n)} ${x.key === "min" ? "min" : x.key === "social" ? "" : n === 1 ? "dia" : "dias"}</small></div>`).join("")}</div>${x.level ? `<button class="btn" data-sh>${ic("share", 18)} Partilhar</button>` : ""}`, { label: x.name }), b2 = $("[data-sh]", q.el); if (b2) b2.onclick = () => { q.close(); setTimeout(() => openShare([toCard(x)]), 230); }; },
    edit: editSheet, goals: goalsSheet, body: bodySheet, sub: subSheet, data: dataSheet, install, out: async () => { if (await ask("Sair da conta?", "Os teus registos ficam guardados.", "Sair", false)) store.signOut(); },
  })[d.a]?.();
}
document.addEventListener("submit", (e) => { if (e.target.dataset.f !== "friend") return; e.preventDefault(); const f = e.target; busy($(".btn", f), async () => { const u = handle(f.u.value); if (u.length < 3) throw oops("Escreve o @ da pessoa."); const x = await store.get(`usernames/${u}`); if (!x) throw oops(`Não encontrámos @${u}.`); await befriend(x.uid); }); });
