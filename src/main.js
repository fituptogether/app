window.addEventListener("error",e=>document.body.insertAdjacentHTML("afterbegin",`<pre style="color:#f88;padding:8px;white-space:pre-wrap">${e.message}</pre>`));
import "./style.css";
import { auth, db } from "./firebase";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, onSnapshot, serverTimestamp, arrayUnion } from "firebase/firestore";

const $app = document.getElementById("app");
const today = () => new Date().toISOString().slice(0, 10);
const BAD = ["merda", "porra", "caralho"]; // filtro de palavras (exemplo)
const clean = (s) => BAD.reduce((t, w) => t.replace(new RegExp(w, "gi"), "***"), s);
let profile = null, tab = "hoje", unsubs = [];
const clearSubs = () => { unsubs.forEach((u) => u()); unsubs = []; };
const $ = (s) => document.querySelector(s);

onAuthStateChanged(auth, async (u) => {
  clearSubs();
  if (!u) return authView();
  const s = await getDoc(doc(db, "users", u.uid));
  profile = s.exists() ? s.data() : null;
  if (!profile?.active) return paywallView();
  shell();
});

function authView(mode = "login") {
  const su = mode === "signup";
  $app.innerHTML = `<img class="logo" src="icon.png"><h2 style="text-align:center">FitUpTogether</h2>
  <div class="card"><input id="em" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Palavra-passe (mín. 6)">
  ${su ? `<input id="un" placeholder="@utilizador"><input id="nm" placeholder="Nome"><input id="ht" type="number" placeholder="Altura (cm)"><input id="wt" type="number" placeholder="Peso (kg)">` : ""}
  <button id="go">${su ? "Criar conta" : "Entrar"}</button><button class="alt" id="sw">${su ? "Já tenho conta" : "Criar conta"}</button><p id="err" class="small"></p></div>`;
  $("#sw").onclick = () => authView(su ? "login" : "signup");
  $("#go").onclick = async () => {
    try {
      const em = $("#em").value, pw = $("#pw").value;
      if (!su) return await signInWithEmailAndPassword(auth, em, pw);
      const v = (id) => $("#" + id).value.trim();
      if (!v("un") || !v("nm") || !v("ht") || !v("wt")) throw new Error("Nome, altura e peso são obrigatórios.");
      const c = await createUserWithEmailAndPassword(auth, em, pw);
      await setDoc(doc(db, "users", c.user.uid), { username: "@" + v("un").replace("@", ""), name: v("nm"), height: +v("ht"), weight: +v("wt"), active: false, createdAt: serverTimestamp() });
    } catch (e) { $("#err").textContent = e.message; }
  };
}

function paywallView() {
  $app.innerHTML = `<img class="logo" src="icon.png"><div class="card"><h3>Subscrição 3,99 €/mês</h3>
  <p class="small">Pagamento simulado: gera uma chave de ativação na base de dados.</p>
  <button id="pay">Simular pagamento</button><input id="key" placeholder="Chave de ativação"><button id="act">Ativar</button>
  <button class="alt" id="out">Sair</button><p id="err" class="small"></p></div>`;
  const uid = auth.currentUser.uid;
  $("#pay").onclick = async () => { await setDoc(doc(db, "activations", uid), { key: "FITUPTOGETHER", createdAt: serverTimestamp() }); $("#err").textContent = "Pagamento simulado. Chave gerada: introduz-a acima."; };
  $("#act").onclick = async () => {
    const s = await getDoc(doc(db, "activations", uid));
    if (s.exists() && s.data().key === $("#key").value.trim()) { await updateDoc(doc(db, "users", uid), { active: true }); location.reload(); }
    else $("#err").textContent = "Chave inválida (ou ainda não simulaste o pagamento).";
  };
  $("#out").onclick = () => signOut(auth);
}

function shell() {
  $app.innerHTML = `<div id="view"></div><nav>${["hoje", "grupos", "perfil"].map((t) => `<button data-t="${t}" class="${t === tab ? "on" : ""}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</nav>`;
  document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; clearSubs(); shell(); }));
  ({ hoje: hojeView, grupos: gruposView, perfil: perfilView })[tab]();
}

function hojeView() {
  const uid = auth.currentUser.uid, goal = Math.round(profile.weight * 30);
  $("#view").innerHTML = `<h2>Hoje</h2><div class="card"><div id="tot"></div></div>
  <div class="card"><button id="water">+ 250 ml de água</button></div>
  <div class="card"><input id="q" placeholder="Pesquisar alimento (Open Food Facts)"><button id="s">Pesquisar</button><div id="res"></div></div><div id="log"></div>`;
  unsubs.push(onSnapshot(query(collection(db, "users", uid, "logs"), where("date", "==", today())), (snap) => {
    const l = snap.docs.map((d) => d.data()), kcal = l.reduce((a, x) => a + (x.kcal || 0), 0), ml = l.reduce((a, x) => a + (x.water || 0), 0);
    $("#tot").innerHTML = `<b>${Math.round(kcal)}</b> / ~${goal} kcal (estimativa) · <b>${ml}</b> ml água`;
    $("#log").innerHTML = l.filter((x) => x.name).map((x) => `<div class="card small">${x.name} · ${Math.round(x.kcal)} kcal</div>`).join("");
  }));
  $("#water").onclick = () => addDoc(collection(db, "users", uid, "logs"), { date: today(), water: 250 });
  $("#s").onclick = async () => {
    $("#res").textContent = "A pesquisar…";
    const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent($("#q").value)}&search_simple=1&json=1&page_size=8&fields=product_name,nutriments`);
    const p = (await r.json()).products.filter((x) => x.product_name && x.nutriments?.["energy-kcal_100g"] != null);
    $("#res").innerHTML = p.map((x, i) => `<div class="row"><span>${x.product_name} <span class="small">${Math.round(x.nutriments["energy-kcal_100g"])} kcal/100g</span></span><button data-i="${i}">+</button></div>`).join("") || "Sem resultados.";
    $("#res").querySelectorAll("button").forEach((b) => (b.onclick = () => {
      const x = p[b.dataset.i], g = +prompt("Quantas gramas?", "100");
      if (g > 0) addDoc(collection(db, "users", uid, "logs"), { date: today(), name: x.product_name, kcal: (x.nutriments["energy-kcal_100g"] * g) / 100 });
    }));
  };
}

function gruposView(openId) {
  const uid = auth.currentUser.uid;
  if (openId) return chatView(openId);
  $("#view").innerHTML = `<h2>Grupos</h2><div class="card"><input id="gn" placeholder="Nome do grupo"><button id="mk">Criar grupo (máx. 2)</button><p id="err" class="small"></p></div><div id="gl"></div>`;
  let all = [];
  unsubs.push(onSnapshot(collection(db, "groups"), (snap) => {
    all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    $("#gl").innerHTML = all.map((g) => `<div class="card row"><span>${g.name}<br><span class="small">${g.members.length} membros</span></span><button data-id="${g.id}">${g.members.includes(uid) ? "Abrir" : "Entrar"}</button></div>`).join("");
    $("#gl").querySelectorAll("button").forEach((b) => (b.onclick = async () => {
      const g = all.find((x) => x.id === b.dataset.id);
      if (!g.members.includes(uid)) {
        if (all.filter((x) => x.members.includes(uid)).length >= 8) return ($("#err").textContent = "Máximo de 8 grupos.");
        await updateDoc(doc(db, "groups", g.id), { members: arrayUnion(uid) });
      }
      clearSubs(); gruposView(g.id);
    }));
  }));
  $("#mk").onclick = async () => {
    const n = $("#gn").value.trim();
    if (!n) return;
    if (all.filter((x) => x.ownerId === uid).length >= 2) return ($("#err").textContent = "Máximo de 2 grupos criados.");
    await addDoc(collection(db, "groups"), { name: clean(n), ownerId: uid, members: [uid], public: true, createdAt: serverTimestamp() });
  };
}

function chatView(id) {
  $("#view").innerHTML = `<button class="alt" id="bk">← Grupos</button><div class="card" id="ms" style="min-height:240px"></div><div class="row"><input id="tx" placeholder="Mensagem"><button id="sd">Enviar</button></div>`;
  $("#bk").onclick = () => { clearSubs(); gruposView(); };
  unsubs.push(onSnapshot(query(collection(db, "groups", id, "messages"), orderBy("createdAt")), (s) => {
    $("#ms").innerHTML = s.docs.map((d) => `<div class="msg"><b>${d.data().user}</b> ${d.data().text}</div>`).join("");
    window.scrollTo(0, document.body.scrollHeight);
  }));
  const send = async () => { const t = $("#tx").value.trim(); if (!t) return; $("#tx").value = ""; await addDoc(collection(db, "groups", id, "messages"), { uid: auth.currentUser.uid, user: profile.username, text: clean(t), createdAt: serverTimestamp() }); };
  $("#sd").onclick = send; $("#tx").onkeydown = (e) => e.key === "Enter" && send();
}

function perfilView() {
  $("#view").innerHTML = `<h2>Perfil</h2><div class="card"><b>${profile.name}</b> ${profile.username}<br><span class="small">${profile.height} cm · ${profile.weight} kg</span></div>
  <div class="card small">As metas de calorias e água são estimativas, não aconselhamento médico.</div><button class="alt" id="out">Sair</button>`;
  $("#out").onclick = () => signOut(auth);
}
