// Antes da app: apresentação, conta, pagamento simulado e perguntas.
import { S, store, KEY, PRICE, PRIVACY, mem } from "./state.js";
import { $, $$, em, ic, esc, root, mascot, busy, oops, sheet, toast, fields, num, message } from "./ui.js";
import { ACTIVITY, GOALS, METRICS, targets, handle } from "./calc.js";

export const TAKEN = "Pedimos desculpa, mas esse @ já está a ser utilizado. Escolhe outro.";
const demoTag = () => store.demo ? '<p class="demo-tag">Modo demonstração. Nada disto é guardado.</p>' : "";
const google = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 8 3l5.7-5.7A20 20 0 1 0 44 24c0-1.4-.1-2.7-.4-4z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.800A12 12 0 0 1 24 12c3 0 5.8 1.1 8 3l5.7-5.700A20 20 0 0 0 6.3 14.700z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.200l-6.2-5.200A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20H24v8h11.300a12 12 0 0 1-4.1 5.600l6.2 5.200C37 39.2 44 34 44 24c0-1.4-.1-2.7-.4-4z"/></svg>';

const SLIDES = [
  ["O teu dia,<br>num só ecrã.", "Comida, água, treino e passos. Regista em segundos e vê logo quanto falta.", `
    <div class="art a1"><div class="tile t-big"><span>Restam</span><b>1 240</b><small>kcal</small></div>
    <div class="tile t-a">${em("drop", 34)}<b>1,5 L</b></div><div class="tile t-b">${em("shoe", 34)}<b>7 420</b></div><img src="${mascot}" alt=""></div>`],
  ["Em grupo<br>custa menos.", "Junta amigos, entra em grupos e façam o mesmo desafio na mesma semana.", `
    <div class="art a2"><div class="bub b1">Quem corre hoje?</div><div class="bub b2 mine">Eu! Às 19h</div><div class="tile rank">
    <p><i style="--c:#ff8a1f">I</i>Inês<b>14 km</b></p><p class="you"><i style="--c:#12b85a">T</i>Tu<b>12 km</b></p><p><i style="--c:#7a5cff">M</i>Marta<b>11 km</b></p></div><img src="${mascot}" alt=""></div>`],
  ["Um dia<br>de cada vez.", "Cada dia registado aumenta a tua sequência. Aos 3, 7 e 30 dias ganhas medalhas.", `
    <div class="art a3">${em("fire", 168)}<b class="big">7</b><div class="wk">${["S", "T", "Q", "Q", "S", "S", "D"].map((d) => `<i>${d}${ic("check", 14)}</i>`).join("")}</div></div>`],
];
export function onboarding(i = 0) {
  const [t, p, art] = SLIDES[i], last = i === 2;
  root().innerHTML = `<main class="ob s${i}"><button class="skip" data-skip>${last ? "" : "Saltar"}</button>${art}
    <div class="ob-t"><div class="dots" aria-label="Passo ${i + 1} de 3">${SLIDES.map((_, n) => `<i class="${n === i ? "on" : ""}"></i>`).join("")}</div>
    <h1>${t}</h1><p>${p}</p><button class="btn" data-go>${last ? "Começar" : "Continuar"}</button>
    <button class="link" data-login>Já tens conta? <b>Entrar</b></button></div></main>`;
  const done = (mode) => { mem.set("seen", 1); auth(mode); };
  $("[data-go]").onclick = () => last ? done("new") : onboarding(i + 1);
  $("[data-skip]").onclick = () => done("new");
  $("[data-login]").onclick = () => done("in");
  let x = null; const m = $(".ob");
  m.onpointerdown = (e) => { x = e.clientX; };
  m.onpointerup = (e) => { if (x === null) return; const d = e.clientX - x; x = null; if (d < -50 && !last) onboarding(i + 1); if (d > 50 && i) onboarding(i - 1); };
}

export function auth(mode = "new") {
  root().innerHTML = `<main class="auth"><div class="auth-top"><img src="${mascot}" alt="Mascote da FitUpTogether" width="190"><b class="word">FitUpTogether</b></div>
    <section class="auth-sheet">${demoTag()}<h1>${mode === "in" ? "Bem-vindo de volta" : "Cria a tua conta"}</h1>
    <button class="btn white" data-google>${google} Continuar com o Google</button>
    <p class="or"><span>ou com o teu email</span></p>
    <form novalidate><label class="fl">Email<input name="email" type="email" autocomplete="email" inputmode="email" placeholder="nome@email.pt" required></label>
    <label class="fl">Palavra-passe<span class="pw"><input name="password" type="password" autocomplete="${mode === "in" ? "current-password" : "new-password"}" minlength="8" placeholder="${mode === "in" ? "A tua palavra-passe" : "Pelo menos 8 caracteres"}" required><button type="button" data-eye aria-label="Mostrar palavra-passe">${ic("eye")}</button></span></label>
    ${mode === "in" ? '<button type="button" class="link left" data-reset>Esqueci-me da palavra-passe</button>' : ""}
    <button class="btn">${mode === "in" ? "Entrar" : "Criar conta"}</button></form>
    <button class="link" data-swap>${mode === "in" ? "Ainda não tens conta? <b>Criar conta</b>" : "Já tens conta? <b>Entrar</b>"}</button>
    <p class="fine">Ao continuares aceitas a <a href="${PRIVACY}" target="_blank" rel="noopener">política de privacidade</a>.</p></section></main>`;
  $("[data-google]").onclick = (e) => { const b = e.currentTarget; busy(b, async () => { try { await store.google(); } catch (x) { if (!/popup-closed|cancelled/.test(x.code)) throw x; } }); };
  $("[data-swap]").onclick = () => auth(mode === "in" ? "new" : "in");
  $("[data-eye]").onclick = () => { const f = $("[name=password]"); f.type = f.type === "password" ? "text" : "password"; };
  $("form").onsubmit = (e) => {
    e.preventDefault(); const f = fields(e.target);
    busy($("form .btn"), async () => {
      if (!/^\S+@\S+\.\S+$/.test(f.email)) throw oops("Escreve um email válido.");
      if (f.password.length < (mode === "in" ? 1 : 8)) throw oops(mode === "in" ? "Escreve a tua palavra-passe." : "A palavra-passe precisa de pelo menos 8 caracteres.");
      await (mode === "in" ? store.signIn : store.signUp)(f.email.trim(), f.password);
    });
  };
  const r = $("[data-reset]");
  if (r) r.onclick = () => busy(r, async () => {
    const email = $("[name=email]").value.trim(); if (!email) throw oops("Escreve primeiro o teu email em cima.");
    await store.reset(email); toast("Se houver conta com esse email, vais receber uma ligação para mudar a palavra-passe.");
  });
}

/** Página do plano, com a linha do tempo da experiência grátis. */
export function plan(next) {
  let p = "trial"; const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("pt-PT", { day: "numeric", month: "long" });
  root().innerHTML = `<main class="plan"><div class="plan-top"><button class="rb dark" data-out aria-label="Sair da conta">${ic("x")}</button><img src="${mascot}" alt=""><h1>Experimenta tudo durante 7 dias</h1></div>
    <section class="plan-b">${demoTag()}<ol class="tl"><li>${em("bolt", 26)}<div><b>Hoje</b><span>Entras já, com tudo incluído. Pagas 0 €.</span></div></li>
      <li>${em("bell", 26)}<div><b>${day(5)}</b><span>A app avisa que faltam 2 dias.</span></div></li>
      <li>${em("cal", 26)}<div><b>${day(7)}</b><span>Começa a mensalidade, se não cancelares antes.</span></div></li></ol>
      <fieldset class="opts"><legend class="sr">Escolhe o plano</legend>
      <label><input type="radio" name="p" value="trial" checked><span><b>7 dias grátis</b><small>Depois ${PRICE} por mês</small></span><strong>0 €</strong></label>
      <label><input type="radio" name="p" value="month"><span><b>Mensal</b><small>Começa já, cancelas quando quiseres</small></span><strong>${PRICE}</strong></label></fieldset></section>
    <footer class="dock"><button class="btn" data-pay>Continuar para o pagamento</button><p class="fine">Protótipo académico: o pagamento é simulado e ninguém te cobra nada.</p></footer></main>`;
  $$("[name=p]").forEach((r) => { r.onchange = () => { p = r.value; }; });
  $("[data-pay]").onclick = () => checkout(p, next);
  $("[data-out]").onclick = () => store.signOut();
}

const luhnless = (s) => s.replace(/\D/g, "");
export function cardCheck(f, now = new Date()) {
  const n = luhnless(f.card), [m, y] = f.exp.split("/").map((x) => +x);
  if (n.length < 15) return ["card", "O número precisa de 16 algarismos."];
  if (!m || m > 12 || !(y >= 0) || f.exp.length < 5) return ["exp", "Escreve a validade como 12/30."];
  if (new Date(2000 + y, m, 1) <= now) return ["exp", "Essa validade já passou."];
  if (luhnless(f.cvc).length < 3) return ["cvc", "O código tem 3 algarismos."];
  if (f.holder.trim().length < 2) return ["holder", "Escreve o nome do cartão."];
  if (n === "4000000000000002") return ["card", "Cartão recusado. Experimenta outro número."];
  return null;
}
/** Pagamento de demonstração. O que se escreve no cartão nunca sai deste ecrã nem é guardado. */
export function checkout(p, next) {
  const trial = p === "trial", today = trial ? "0,00 €" : PRICE;
  const yy = String((new Date().getFullYear() + 4) % 100).padStart(2, "0");
  root().innerHTML = `<main class="co"><section class="co-sum"><button class="rb dark" data-back aria-label="Voltar">${ic("back")}</button>
      <p class="co-m"><img src="${mascot}" alt="" width="30">FitUpTogether</p><p class="co-l">${trial ? "Experiência grátis" : "Plano mensal"}</p>
      <h1>${trial ? "7 dias grátis" : `${PRICE} <small>por mês</small>`}</h1>
      <dl><div><dt>FitUpTogether, mensal</dt><dd>${PRICE}</dd></div>${trial ? `<div class="g"><dt>7 dias grátis</dt><dd>−${PRICE}</dd></div>` : ""}<div class="t"><dt>Total hoje</dt><dd>${today}</dd></div></dl></section>
    <form class="co-f" autocomplete="off" novalidate><p class="test">${ic("info", 18)}<span><b>Pagamento simulado.</b> Já pusemos um cartão de teste. Não uses o teu cartão verdadeiro: nada é cobrado nem guardado.</span></p>
      <label class="fl">Email<input value="${esc(S.user.email)}" readonly></label>
      <fieldset class="cardset"><legend>Dados do cartão</legend>
        <span class="cn"><input name="card" aria-label="Número do cartão" inputmode="numeric" autocomplete="off" value="4242 4242 4242 4242" maxlength="19"><i class="brand" data-brand></i></span>
        <input name="exp" aria-label="Validade, mês e ano" inputmode="numeric" autocomplete="off" placeholder="MM/AA" value="12/${yy}" maxlength="5"><input name="cvc" aria-label="Código de segurança" inputmode="numeric" autocomplete="off" placeholder="CVC" value="123" maxlength="4"></fieldset>
      <label class="fl">Nome no cartão<input name="holder" autocomplete="off" value="${esc(S.user.name || "Pessoa de Teste")}" maxlength="40"></label>
      <p class="err" role="alert"></p>
      <button class="btn pay">${ic("lock", 18)}<span>${trial ? "Começar os 7 dias grátis" : `Pagar ${PRICE}`}</span></button>
      <p class="fine">${trial ? `Depois da experiência seriam ${PRICE} por mês.` : "Renova todos os meses."} Cancelas no teu perfil.</p></form></main>`;
  const f = $("form"), brand = () => { const c = f.card.value[0]; $("[data-brand]").textContent = { 4: "Visa", 5: "Mastercard", 2: "Mastercard", 3: "Amex" }[c] || "Cartão"; };
  brand();
  f.card.oninput = () => { f.card.value = luhnless(f.card.value).slice(0, 16).replace(/(.{4})(?=.)/g, "$1 "); brand(); };
  f.exp.oninput = (e) => { const v = luhnless(f.exp.value).slice(0, 4); f.exp.value = v.length > 2 || (v.length === 2 && e.inputType !== "deleteContentBackward") ? `${v.slice(0, 2)}/${v.slice(2)}` : v; };
  f.cvc.oninput = () => { f.cvc.value = luhnless(f.cvc.value).slice(0, 4); };
  $("[data-back]").onclick = () => plan(next);
  const fail = (name, msg) => { $$("[aria-invalid]", f).forEach((x) => x.removeAttribute("aria-invalid")); $(".err").textContent = msg; if (name) { f[name].setAttribute("aria-invalid", "true"); f[name].focus(); } };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const bad = cardCheck(fields(f)); 
    const tries = mem.get("tries", []).filter((t) => Date.now() - t < 6e5);
    if (tries.length >= 5) return fail(null, `Muitas tentativas. Espera ${Math.ceil((6e5 - (Date.now() - tries[0])) / 6e4)} min e tenta outra vez.`);
    mem.set("tries", [...tries, Date.now()]);
    if (bad) return fail(...bad);
    fail(null, "");
    const b = $(".pay"); b.disabled = true; b.classList.add("busy"); $("span", b).textContent = "A validar o pagamento";
    try {
      const now = Date.now(), sub = { key: KEY, active: true, plan: p, createdAt: now, trialEnds: trial ? now + 7 * 864e5 : null };
      await Promise.all([store.limited("pay", S.user.uid, [[`activations/${S.user.uid}`, sub]]), new Promise((r) => setTimeout(r, 1500))]);
      mem.set("tries", []); S.sub = sub; paid(sub, next);
    } catch (x) {
      console.error(x); b.disabled = false; b.classList.remove("busy"); $("span", b).textContent = "Tentar outra vez";
      fail(null, x.code === "permission-denied" ? "O servidor recusou. Espera 10 segundos e tenta outra vez." : message(x));
    }
  };
}
function paid(sub, next) {
  root().innerHTML = `<main class="ok"><div class="tick">${ic("check", 54)}</div><h1>${sub.plan === "trial" ? "Os teus 7 dias começaram" : "Pagamento validado"}</h1>
    <p>Foi um pagamento simulado. A tua conta ficou ativa com esta chave:</p><button class="keyb" data-copy>${em("key", 26)}<b>${KEY}</b>${ic("copy", 18)}</button>
    <button class="btn" data-next>Entrar na app</button></main>`;
  $("[data-copy]").onclick = async () => { try { await navigator.clipboard.writeText(KEY); toast("Chave copiada"); } catch { toast(`Chave: ${KEY}`); } };
  $("[data-next]").onclick = next;
}

/** Perguntas da primeira vez. `d` traz o que já se sabe. */
export function setup(d, save) {
  const year = new Date().getFullYear();
  const a = { name: S.user.name || "", username: "", sex: "", birth: "", height: "", weight: "", activity: "media", goal: "manter", metrics: ["water", "ex", "food"], ...d };
  let i = 0;
  const pick = (name, list, multi) => `<div class="picks ${list.length > 3 ? "two" : ""}">${list.map(([v, t, s, e]) => `<label class="pick"><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${v}" ${(multi ? a[name].includes(v) : a[name] === v) ? "checked" : ""}>${e ? em(e, 34) : ""}<span><b>${t}</b>${s ? `<small>${s}</small>` : ""}</span><i>${ic("check", 13)}</i></label>`).join("")}</div>`;
  const steps = [
    { t: "Como te chamas?", s: "O nome podes mudar depois. O @ é único e fica para sempre: é com ele que os teus amigos te adicionam.", h: () => `<label class="fl">Nome<input name="name" value="${esc(a.name)}" maxlength="40" autocomplete="name"></label><label class="fl">O teu @<span class="at"><i>@</i><input name="username" value="${esc(a.username)}" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="o_teu_nome"></span></label>`,
      ok: async (f) => { a.name = f.name.trim(); a.username = handle(f.username); if (a.name.length < 2) throw oops("Escreve o teu nome."); if (a.username.length < 3) throw oops("O @ precisa de pelo menos 3 letras ou números."); const u = await store.get(`usernames/${a.username}`); if (u && u.uid !== S.user.uid) throw oops(TAKEN); } },
    { t: "Qual é o teu objetivo?", s: "Podes mudar quando quiseres.", h: () => pick("goal", [["perder", ...GOALS.perder, "down"], ["manter", ...GOALS.manter, "scale"], ["ganhar", ...GOALS.ganhar, "muscle"]]), ok: (f) => { a.goal = f.goal; } },
    { t: "Fala-nos de ti", s: "Serve para calcular as tuas metas. Mais ninguém vê isto.", h: () => `<div class="row2"><label class="fl">Altura (cm)<input name="height" type="number" inputmode="numeric" min="100" max="230" value="${a.height}" placeholder="170"></label><label class="fl">Peso (kg)<input name="weight" inputmode="decimal" value="${a.weight}" placeholder="68"></label></div><label class="fl">Ano em que nasceste<input name="birth" type="number" inputmode="numeric" min="1920" max="${year}" value="${a.birth}" placeholder="2004"></label><fieldset class="seg"><legend>Sexo, para a fórmula das calorias</legend>${[["f", "Feminino"], ["m", "Masculino"], ["", "Prefiro não dizer"]].map(([v, t]) => `<label><input type="radio" name="sex" value="${v}" ${a.sex === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`,
      ok: (f) => { const kg = +String(f.weight).replace(",", "."); if (!(f.height >= 100 && f.height <= 230)) throw oops("Escreve a altura em centímetros, por exemplo 170."); if (!(kg >= 25 && kg <= 300)) throw oops("Escreve o peso em quilos, por exemplo 68."); if (!(f.birth >= 1920 && f.birth <= year - 5)) throw oops("Escreve o ano em que nasceste, por exemplo 2004."); Object.assign(a, { height: +f.height, weight: Math.round(kg * 10) / 10, birth: +f.birth, sex: f.sex }); } },
    { t: "Como é o teu dia?", s: "Conta o trabalho, as aulas e os treinos.", h: () => pick("activity", [["leve", ...ACTIVITY.leve.slice(1), "sit"], ["media", ...ACTIVITY.media.slice(1), "walk"], ["alta", ...ACTIVITY.alta.slice(1), "bolt"]]), ok: (f) => { a.activity = f.activity; } },
    { t: "Onde queres criar sequências?", s: "Escolhe pelo menos uma. Cada uma conta os seus dias seguidos.", h: () => pick("metrics", [["water", METRICS.water, "Um registo por dia", "drop"], ["ex", METRICS.ex, "Treinos e corridas", "run"], ["food", METRICS.food, "Calorias e macros", "plate"]], true), ok: () => { a.metrics = $$("[name=metrics]:checked").map((x) => x.value); if (!a.metrics.length) throw oops("Escolhe pelo menos uma."); } },
    { t: "As tuas metas", s: "Uma estimativa feita para ti. Podes ajustá-la quando quiseres.", h: () => { const t = targets(a), k = [["meat", "Proteína", t.p, 4, "#c8f560"], ["bread", "Hidratos", t.c, 4, "#ffd166"], ["avocado", "Gordura", t.f, 9, "#ff9d5c"]]; return `<div class="goalbox"><small>Por dia, cerca de</small><b>${num(t.kcal)}</b><span>kcal</span><div class="split" aria-hidden="true">${k.map(([, , g, c, col]) => `<i style="flex:${g * c};background:${col}"></i>`).join("")}</div><p>${k.map(([e, n, g, , col]) => `<span>${em(e, 30)}<b>${g} g</b><small><i style="background:${col}"></i>${n}</small></span>`).join("")}</p></div><div class="goalrow"><span>${em("drop", 32)}<b>${num(t.water / 1000, 2)} L</b><small>água</small></span><span>${em("shoe", 32)}<b>${num(t.steps)}</b><small>passos</small></span></div>${t.note ? `<p class="note">${esc(t.note)}</p>` : ""}<label class="chk"><input type="checkbox" name="consent"><span>Autorizo a app a guardar o meu peso, altura e registos para mostrar o meu progresso. Posso retirar isto no perfil.</span></label>${year - a.birth <= 13 ? '<label class="chk"><input type="checkbox" name="parent"><span>Se tenho menos de 13 anos, os meus pais autorizaram esta conta.</span></label>' : ""}`; },
      ok: (f) => { if (!f.consent) throw oops("Precisamos da tua autorização para guardar estes dados."); if (year - a.birth <= 13 && !f.parent) throw oops("Confirma a autorização dos teus pais."); } },
  ];
  const CHEER = ["Vamos a isto!", "Boa, continua!", "Já vais a meio", "Falta pouco", "Quase lá!", "Tudo pronto!"];
  root().innerHTML = `<main class="q"><header><button class="rb" data-back aria-label="Voltar">${ic("back")}</button><div class="pg"><p aria-live="polite"></p><span class="prog" role="progressbar" aria-label="Progresso" aria-valuemin="1" aria-valuemax="${steps.length}"><i></i><img src="${mascot}" alt=""></span></div></header><div class="stage"></div></main>`;
  const stage = $(".stage"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let moving = false;
  /** Troca só a pergunta. O cabeçalho fica, para a barra poder deslizar. dir: 1 avança, -1 recua. */
  const draw = async (dir = 0) => {
    const s = steps[i], pct = ((i + 1) / steps.length) * 100, p = $(".pg p"), bar = $(".prog");
    bar.style.setProperty("--p", `${pct}%`); bar.setAttribute("aria-valuenow", i + 1);
    $("[data-back]").classList.toggle("off", !i); $("[data-back]").disabled = !i;
    if (dir) { bar.classList.remove("go"); void bar.offsetWidth; bar.classList.add("go"); }
    const say = () => { p.textContent = CHEER[i]; p.classList.remove("in"); void p.offsetWidth; p.classList.add("in"); };
    const old = $("form", stage);
    if (old && dir && !calm) { moving = true; old.inert = true; await old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-36 * dir}px)` }], { duration: 190, easing: "ease-in", fill: "forwards" }).finished; }
    say(); scrollTo(0, 0);
    stage.innerHTML = `<form novalidate><h1 tabindex="-1">${s.t}</h1><p class="soft">${s.s}</p>${s.h()}<footer class="dock"><button class="btn">${i === steps.length - 1 ? "Entrar na app" : "Continuar"}</button></footer></form>`;
    if (dir && !calm) [...$("form", stage).children].forEach((c, n) => c.animate([{ opacity: 0, transform: `translateX(${44 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: 460, delay: n * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
    moving = false; if (dir) $("h1", stage).focus({ preventScroll: true });
    const g = $(".goalbox>b", stage);
    if (g && !calm) { const to = targets(a).kcal, t0 = performance.now(); const tick = (t) => { const k = Math.min(1, (t - t0) / 900); g.textContent = num(Math.round((to * (1 - (1 - k) ** 3)) / 10) * 10); if (k < 1 && g.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
    const u = $("[name=username]", stage); if (u) { u.oninput = () => { u.value = handle(u.value); u.dataset.t = 1; }; $("[name=name]", stage).oninput = (e) => { if (!u.dataset.t) u.value = handle(e.target.value); }; }
    $("form", stage).onsubmit = (e) => { e.preventDefault(); if (moving) return; busy($("form .btn", stage), async () => { await s.ok(fields(e.target)); if (i < steps.length - 1) { i++; draw(1); } else await save(a); }); };
  };
  $("[data-back]").onclick = () => { if (moving || !i) return; i--; draw(-1); };
  draw();
}
const TIPS = [
  "3 dias seguidos já te dão a primeira medalha de bronze.",
  "Os desafios dos grupos recomeçam todas as segundas-feiras.",
  "O teu peso e a tua altura só tu é que vês.",
  "Um copo de água regista-se com um toque.",
  "Podes criar 2 grupos e entrar em mais 8.",
  "Esqueceste-te de registar ontem? Toca no dia e junta o que falta.",
  "Os teus alimentos mais recentes aparecem logo no topo.",
  "Com amigos, vês quem vai à frente nas sequências.",
];
// O ecrã de carregamento vem já no index.html, para aparecer antes do resto da app.
const SPLASH = root().innerHTML, born = performance.now();
let tipT, tip = Math.floor(Math.random() * TIPS.length);
export function splash() {
  if (!$(".splash")) root().innerHTML = SPLASH;
  const loot = $(".loot"); if (!loot.innerHTML) loot.innerHTML = ["drop", "snack", "m1"].map((k) => em(k, 40)).join("");
  const next = () => { const t = $(".tip"); if (!t) return clearInterval(tipT); t.classList.remove("in"); void t.offsetWidth; t.textContent = TIPS[tip++ % TIPS.length]; t.classList.add("in"); };
  if (!$(".tip").textContent) next();
  clearInterval(tipT); tipT = setInterval(next, 3800);
}
/** Sai com um salto. Na primeira abertura fica pelo menos 1,8 s, para dar tempo de ler a frase. */
export async function leave() {
  const s = $(".splash"); if (!s) return;
  let first = false; try { first = !sessionStorage.getItem("fut-open"); sessionStorage.setItem("fut-open", 1); } catch { /* modo privado */ }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  if (first) await wait(Math.max(0, 1800 - (performance.now() - born)));
  s.classList.add("bye"); await wait(300); clearInterval(tipT);
}
export { sheet };
