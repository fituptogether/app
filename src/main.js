window.addEventListener("error",e=>document.body.insertAdjacentHTML("afterbegin",`<pre style="color:#f88;padding:8px;white-space:pre-wrap">${e.message}</pre>`));
import "./style.css";
import { auth, db } from "./firebase";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendEmailVerification, signOut } from "firebase/auth";
import { doc, getDoc, getDocs, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion } from "firebase/firestore";

navigator.serviceWorker?.register("./sw.js");
const A = document.getElementById("app"), $ = (s) => document.querySelector(s);
const td = () => new Date().toISOString().slice(0, 10);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BAD = ["merda", "porra", "caralho"];
const clean = (s) => BAD.reduce((t, w) => t.replace(new RegExp(w, "gi"), "***"), s);
const MEALS = ["Pequeno-almoço", "Almoço", "Jantar", "Snacks"];
let P = null, U = null, tab = "hoje", subs = [], ip = null;
const off = () => { subs.forEach((f) => f()); subs = []; };
const last = {};
const cool = (k, ms) => { const n = Date.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
const deb = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
const logs = () => collection(db, "users", U.uid, "logs");
const add = (o) => cool("log", 600) && addDoc(logs(), { date: td(), ...o });

// ---- instalar (PWA) ----
const ios = /iphone|ipad/i.test(navigator.userAgent), standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ip = e; $("#inst")?.classList.remove("hide"); });
const inst = () => (standalone ? "" : `<button id="inst" class="alt ${ip || ios ? "" : "hide"}">📲 Instalar a app</button>`);
const bindInst = () => { const b = $("#inst"); if (b) b.onclick = () => (ip ? ip.prompt() : alert("No Safari: toca em Partilhar e depois em «Adicionar ao ecrã principal».")); };

async function boot(u) {
  off();
  if (!u) return authView();
  U = u;
  const s = await getDoc(doc(db, "users", u.uid));
  P = s.exists() ? s.data() : null;
  if (!P) return profileView();
  if (!P.active) return checkoutView();
  shell();
}
onAuthStateChanged(auth, boot);

function authView() {
  A.innerHTML = `<div class="hero"><img class="logo" src="icon.png"><h1>FitUp<span>Together</span></h1><p>Consistência, comunidade e progresso.</p></div>
  <div class="card"><button class="g" id="gg">Continuar com Google</button><div class="or">ou</div>
  <input id="em" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Palavra-passe (mín. 6)">
  <button id="li">Entrar</button><button class="alt" id="su">Criar conta</button><p id="err" class="small"></p>${inst()}</div>`;
  bindInst();
  const er = (e) => ($("#err").textContent = e.message);
  $("#gg").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(er);
  $("#li").onclick = () => signInWithEmailAndPassword(auth, $("#em").value, $("#pw").value).catch(er);
  $("#su").onclick = () => createUserWithEmailAndPassword(auth, $("#em").value, $("#pw").value).then((c) => sendEmailVerification(c.user)).catch(er);
}

function profileView() {
  A.innerHTML = `<div class="hero"><h2>Vamos conhecer-te</h2></div><div class="card">
  <input id="un" placeholder="@utilizador"><input id="nm" placeholder="Nome" value="${esc(U.displayName || "")}">
  <input id="ht" type="number" placeholder="Altura (cm)"><input id="wt" type="number" placeholder="Peso (kg)">
  <select id="gl"><option value="perder">Perder peso</option><option value="ganhar">Ganhar massa muscular</option><option value="manter">Manter a forma</option></select>
  <button id="ok">Continuar</button><button class="alt" id="out">Sair</button><p id="err" class="small"></p></div>`;
  $("#out").onclick = () => signOut(auth);
  $("#ok").onclick = async () => {
    const v = (i) => $("#" + i).value.trim();
    if (!v("un") || !v("nm") || !v("ht") || !v("wt")) return ($("#err").textContent = "Preenche todos os campos.");
    await setDoc(doc(db, "users", U.uid), { username: "@" + v("un").replace("@", ""), name: v("nm"), height: +v("ht"), weight: +v("wt"), goal: v("gl"), active: false, createdAt: serverTimestamp() });
    boot(U);
  };
}

function checkoutView() {
  let plan = "trial";
  const warn = !U.emailVerified && U.providerData[0]?.providerId === "password" ? `<p class="small">Enviámos-te um email de verificação. Confirma-o quando puderes.</p>` : "";
  A.innerHTML = `<div class="hero"><img class="logo" src="icon.png"><h2>Escolhe o teu plano</h2></div>${warn}
  <div class="card"><button id="p1">🎁 Teste gratuito 7 dias, depois 3,99 €/mês</button><button class="alt" id="p2">Subscrição 3,99 €/mês</button></div>
  <div class="card hide" id="pay"><h3>Realizar pagamento</h3><p class="small">Checkout simulado: aceita dados fictícios.</p>
  <input id="cn" placeholder="Nome no cartão"><input id="cc" inputmode="numeric" placeholder="Número do cartão"><div class="row"><input id="cd" placeholder="MM/AA"><input id="cv" placeholder="CVC"></div>
  <button id="go">Pagar</button><p id="err" class="small"></p></div><button class="alt" id="out">Sair</button>`;
  const pick = (p) => { plan = p; $("#pay").classList.remove("hide"); $("#go").textContent = p === "trial" ? "Começar teste grátis" : "Pagar 3,99 €"; };
  $("#p1").onclick = () => pick("trial"); $("#p2").onclick = () => pick("month");
  $("#out").onclick = () => signOut(auth);
  $("#go").onclick = async () => {
    if (!["cn", "cc", "cd", "cv"].every((i) => $("#" + i).value.trim())) return ($("#err").textContent = "Preenche todos os campos.");
    await updateDoc(doc(db, "users", U.uid), { active: true, plan, paidAt: serverTimestamp() });
    boot(U);
  };
}

function shell() {
  const T = [["hoje", "🏠", "Hoje"], ["grupos", "👥", "Grupos"], ["atividade", "🔥", "Atividade"], ["perfil", "👤", "Perfil"]];
  A.innerHTML = `<div id="view"></div><nav>${T.map(([t, i, n]) => `<button data-t="${t}" class="${t === tab ? "on" : ""}"><b>${i}</b>${n}</button>`).join("")}</nav>`;
  document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; off(); shell(); }));
  ({ hoje, grupos: () => grupos(), atividade, perfil })[tab]();
}

function ring(pct) { return `<div style="position:relative"><svg class="ring" viewBox="0 0 120 120"><defs><linearGradient id="gr"><stop offset="0" stop-color="#4ade80"/><stop offset="1" stop-color="#bef264"/></linearGradient></defs><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" style="stroke-dashoffset:${327 * (1 - Math.min(1, pct))}"/></svg>`; }
const bar = (a, b) => `<div class="bar"><i style="width:${Math.min(100, (a / b) * 100)}%"></i></div>`;

function hoje() {
  const goal = Math.round(P.weight * 30 + (P.goal === "perder" ? -400 : P.goal === "ganhar" ? 300 : 0)), gp = Math.round(P.weight * 1.8), gf = Math.round((goal * 0.28) / 9), gc = Math.round((goal - gp * 4 - gf * 9) / 4);
  $("#view").innerHTML = `<h2>Olá, ${esc(P.name)} 👋</h2><div id="dyn"></div>`;
  subs.push(onSnapshot(query(logs(), where("date", "==", td())), (snap) => {
    const L = snap.docs.map((d) => ({ id: d.id, ...d.data() })), F = L.filter((x) => x.type === "food");
    const S = (k, a = F) => a.reduce((t, x) => t + (x[k] || 0), 0), food = S("kcal"), ex = S("kcal", L.filter((x) => x.type === "ex")), ml = S("ml", L.filter((x) => x.type === "water")), rem = goal - food + ex;
    $("#dyn").innerHTML = `<div class="card"><div class="ringw">${ring(food / goal)}<div class="rc" style="top:36px">${Math.round(rem)}<small>restantes</small></div></div>
    <div style="flex:1"><small>Meta base</small> <b>${goal}</b><br><small>Comida</small> <b>${Math.round(food)}</b><br><small>Exercício</small> <b>${Math.round(ex)}</b></div></div></div>
    <div class="card"><small>Proteína ${Math.round(S("p"))}/${gp} g</small>${bar(S("p"), gp)}<small>Hidratos ${Math.round(S("c"))}/${gc} g</small>${bar(S("c"), gc)}<small>Gordura ${Math.round(S("f"))}/${gf} g</small>${bar(S("f"), gf)}</div>
    ${MEALS.map((m, i) => `<div class="card"><div class="row"><h3>${m}</h3><button data-a="add" data-m="${i}" style="flex:none;width:auto;padding:8px 14px">+</button></div>${F.filter((x) => x.meal === i).map((x) => `<div class="it"><span>${esc(x.name)}<small>${x.g} g</small></span><span>${Math.round(x.kcal)} kcal <i data-a="del" data-id="${x.id}">✕</i></span></div>`).join("") || '<small>Nada registado</small>'}</div>`).join("")}
    <div class="card"><h3>💧 Água ${ml}/2000 ml</h3>${bar(ml, 2000)}<button data-a="water">+ 250 ml</button></div>
    <div class="card"><h3>🏃 Exercício</h3><div class="row"><input id="exm" type="number" placeholder="Minutos"><button data-a="ex">Adicionar</button></div></div>
    <div class="card"><h3>⚖️ Peso (${P.weight} kg)</h3><div class="row"><input id="wtv" type="number" step="0.1" placeholder="kg"><button data-a="wt">Registar</button></div></div>`;
  }));
  A.onclick = async (e) => {
    const t = e.target.closest("[data-a]"); if (!t || tab !== "hoje") return;
    const a = t.dataset.a;
    if (a === "water") add({ type: "water", ml: 250 });
    if (a === "del") deleteDoc(doc(db, "users", U.uid, "logs", t.dataset.id));
    if (a === "add") openSearch(+t.dataset.m);
    if (a === "ex" && +$("#exm").value > 0) add({ type: "ex", min: +$("#exm").value, kcal: +$("#exm").value * 7 });
    if (a === "wt" && +$("#wtv").value > 0) { const kg = +$("#wtv").value; add({ type: "weight", kg }); P.weight = kg; updateDoc(doc(db, "users", U.uid), { weight: kg }); }
  };
}

const memo = new Map();
function openSearch(meal) {
  const o = document.createElement("div"); o.className = "ov";
  o.innerHTML = `<button class="alt" id="cl">← Fechar</button><input id="q" placeholder="Pesquisar um alimento"><div id="res"></div>`;
  document.body.append(o); $("#cl").onclick = () => o.remove();
  const find = deb(async (q) => {
    if (q.length < 3) return;
    $("#res").textContent = "A pesquisar…";
    if (!memo.has(q)) { const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=10&fields=product_name,nutriments`); memo.set(q, (await r.json()).products.filter((x) => x.product_name && x.nutriments?.["energy-kcal_100g"] != null)); }
    const p = memo.get(q), n = (x, k) => x.nutriments[k + "_100g"] || 0;
    $("#res").innerHTML = p.map((x, i) => `<div class="it"><span>${esc(x.product_name)}<small>${Math.round(n(x, "energy-kcal"))} kcal/100 g</small></span><button data-i="${i}" style="width:auto;padding:6px 14px">+</button></div>`).join("") || "Sem resultados.";
    $("#res").querySelectorAll("button").forEach((b) => (b.onclick = () => {
      const x = p[b.dataset.i], g = +prompt("Quantas gramas?", "100"), k = g / 100;
      if (g > 0 && add({ type: "food", meal, name: x.product_name, g, kcal: n(x, "energy-kcal") * k, p: n(x, "proteins") * k, c: n(x, "carbohydrates") * k, f: n(x, "fat") * k })) o.remove();
    }));
  }, 500);
  $("#q").oninput = (e) => find(e.target.value.trim());
}

function grupos(openId) {
  if (openId) return chat(openId);
  $("#view").innerHTML = `<h2>Grupos</h2><div class="card"><input id="gn" placeholder="Nome do grupo"><button id="mk">Criar grupo (máx. 2)</button><p id="err" class="small"></p></div><input id="gs" placeholder="Pesquisar grupos"><div id="gl"></div>`;
  let all = [], q = "";
  const draw = () => ($("#gl").innerHTML = all.filter((g) => g.name.toLowerCase().includes(q)).map((g) => `<div class="card row"><span>${esc(g.name)}<br><small>${g.members.length} membros</small></span><button data-id="${g.id}" style="flex:none;width:auto">${g.members.includes(U.uid) ? "Abrir" : "Entrar"}</button></div>`).join("") || '<small>Ainda não há grupos.</small>');
  subs.push(onSnapshot(query(collection(db, "groups"), limit(30)), (s) => { all = s.docs.map((d) => ({ id: d.id, ...d.data() })); draw(); }));
  $("#gs").oninput = deb((e) => { q = e.target.value.toLowerCase(); draw(); }, 300);
  $("#gl").onclick = async (e) => {
    const id = e.target.dataset.id; if (!id) return; const g = all.find((x) => x.id === id);
    if (!g.members.includes(U.uid)) { if (all.filter((x) => x.members.includes(U.uid)).length >= 10) return ($("#err").textContent = "Máximo de 10 grupos."); await updateDoc(doc(db, "groups", id), { members: arrayUnion(U.uid) }); }
    off(); grupos(id);
  };
  $("#mk").onclick = async () => {
    const n = $("#gn").value.trim(); if (!n || !cool("mk", 3000)) return;
    if (all.filter((x) => x.ownerId === U.uid).length >= 2) return ($("#err").textContent = "Máximo de 2 grupos criados.");
    await addDoc(collection(db, "groups"), { name: clean(n), ownerId: U.uid, members: [U.uid], createdAt: serverTimestamp() });
  };
}

function chat(id) {
  $("#view").innerHTML = `<button class="alt" id="bk">← Grupos</button><div class="card" id="ms" style="min-height:260px"></div><div class="row"><input id="tx" placeholder="Mensagem"><button id="sd" style="flex:none;width:auto">Enviar</button></div>`;
  $("#bk").onclick = () => { off(); grupos(); };
  subs.push(onSnapshot(query(collection(db, "groups", id, "messages"), orderBy("createdAt", "desc"), limit(30)), (s) => {
    $("#ms").innerHTML = s.docs.reverse().map((d) => `<div class="msg"><b>${esc(d.data().user)}</b> ${esc(d.data().text)}</div>`).join("");
    window.scrollTo(0, document.body.scrollHeight);
  }));
  const send = async () => { const t = $("#tx").value.trim(); if (!t || !cool("chat", 1500)) return; $("#tx").value = ""; await addDoc(collection(db, "groups", id, "messages"), { uid: U.uid, user: P.username, text: clean(t).slice(0, 300), createdAt: serverTimestamp() }); };
  $("#sd").onclick = send; $("#tx").onkeydown = (e) => e.key === "Enter" && send();
}

async function atividade() {
  $("#view").innerHTML = `<h2>Atividade</h2><div class="card">A carregar…</div>`;
  const s = await getDocs(query(logs(), limit(500))), days = { water: new Set(), ex: new Set(), food: new Set() };
  s.forEach((d) => { const x = d.data(); days[x.type]?.add(x.date); });
  const streak = (set) => { let n = 0; const d = new Date(); if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1); while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); } return n; };
  const M = [["water", "Água", "💧"], ["ex", "Treino", "🏃"], ["food", "Macros", "🥗"]];
  $("#view").innerHTML = `<h2>Atividade</h2>${M.map(([k, n, i]) => `<div class="card row"><div><div class="big">${streak(days[k])} dias</div><small>${i} streak de ${n} · ${days[k].size} dias no total</small></div><div class="flame">🔥</div></div>`).join("")}
  <div class="card"><h3>Conquistas</h3>${M.map(([k, n, i]) => `<small>${i} ${n}</small><div class="badges">${[[3, "🥉", "Bronze"], [7, "🥈", "Prata"], [30, "🥇", "Ouro"]].map(([d, e, l]) => `<div class="${days[k].size >= d ? "" : "lock"}"><div class="bd">${e}</div><small>${l} · ${d}d</small></div>`).join("")}</div><br>`).join("")}</div>`;
}

function perfil() {
  $("#view").innerHTML = `<h2>Perfil</h2><div class="card"><h3>${esc(P.name)} <small>${esc(P.username)}</small></h3><small>${P.height} cm · ${P.weight} kg · objetivo: ${esc(P.goal)}<br>Plano: ${P.plan === "trial" ? "teste de 7 dias" : "3,99 €/mês"}</small></div>
  <div class="card small">As metas de calorias e macros são estimativas, não aconselhamento médico.</div>${inst()}<button class="alt" id="out">Sair</button>`;
  bindInst(); $("#out").onclick = () => signOut(auth);
}
