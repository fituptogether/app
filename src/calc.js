// Contas puras, sem ecrã nem base de dados. Testadas em test/calc.test.js.
export const pad = (n) => String(n).padStart(2, "0");
export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const monday = (s) => shift(s, -((parse(s).getDay() + 6) % 7));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const ACTIVITY = {
  leve: [1.375, "Mexo-me pouco", "Trabalho ou aulas sentado"],
  media: [1.55, "Mexo-me bastante", "Ando a pé ou treino 2 a 4 vezes"],
  alta: [1.725, "Treino quase sempre", "5 ou mais treinos por semana"],
};
export const GOALS = {
  perder: ["Perder peso", "Um défice pequeno, para manteres a energia"],
  manter: ["Manter a forma", "Comer o que gastas"],
  ganhar: ["Ganhar massa muscular", "Um pouco acima do que gastas"],
};

/** Estimativa de metas (Mifflin-St Jeor). Nunca desce abaixo de um mínimo seguro. */
export function targets(p, year = new Date().getFullYear()) {
  const kg = +p.weight || 70, cm = +p.height || 170, age = p.birth ? year - p.birth : 25;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + ({ m: 5, f: -161 }[p.sex] ?? -78);
  const keep = bmr * (ACTIVITY[p.activity]?.[0] || 1.375);
  const bmi = kg / (cm / 100) ** 2;
  let goal = p.goal, note = "";
  if (goal === "perder" && age < 18) { goal = "manter"; note = "Ainda estás a crescer, por isso até aos 18 anos a tua meta é manter e não cortar calorias."; }
  else if (goal === "perder" && bmi < 18.5) { goal = "manter"; note = "O teu peso já está abaixo do habitual para a tua altura. Mostramos a meta para o manteres."; }
  let kcal = keep;
  if (goal === "perder") kcal = keep - Math.min(500, keep * 0.15);
  if (goal === "ganhar") kcal = keep * 1.1;
  kcal = Math.max(kcal, bmr, { m: 1500, f: 1200 }[p.sex] ?? 1400);
  kcal = Math.round(kcal / 10) * 10;
  const protein = Math.round(Math.min(kg, 110) * (goal === "manter" ? 1.4 : 1.7));
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const water = clamp(Math.round((kg * 35) / 250) * 250, 1500, 3500);
  return { kcal, p: protein, f: fat, c: carbs, water, steps: 8000, note };
}

/** Dias seguidos até hoje. Hoje ainda sem registo não quebra; ontem sem registo quebra. */
export function streak(days, today = iso()) {
  const set = new Set(days);
  let d = set.has(today) ? today : shift(today, -1), n = 0;
  while (set.has(d)) { n++; d = shift(d, -1); }
  return n;
}
export function best(days) {
  let top = 0, run = 0, prev = null;
  for (const d of [...new Set(days)].sort()) { run = prev && shift(prev, 1) === d ? run + 1 : 1; top = Math.max(top, run); prev = d; }
  return top;
}

// MET aproximados do Compendium of Physical Activities
export const EXERCISES = [
  ["forca", "Musculação", 5, "dumbbell"], ["corrida", "Corrida", 9, "footprints"], ["caminhada", "Caminhada", 3.5, "map"],
  ["bicicleta", "Bicicleta", 7, "bike"], ["natacao", "Natação", 7, "waves"], ["futebol", "Futebol", 8, "volleyball"],
  ["hiit", "HIIT", 8, "zap"], ["yoga", "Ioga ou pilates", 3, "flower"], ["danca", "Dança", 6, "music"], ["outro", "Outro", 5, "activity"],
];
export const burn = (type, min, kg) => Math.round(((EXERCISES.find((e) => e[0] === type)?.[2] || 5) * 3.5 * (kg || 70)) / 200 * min);
/** O gasto com passos conta só acima de 4000, que já entram no nível de atividade. */
export const stepKcal = (steps, kg) => Math.round(Math.max(0, steps - 4000) * 0.0005 * (kg || 70));

export function sumDay(logs) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, ex: 0, min: 0, km: 0, water: 0, steps: 0, weight: null };
  for (const l of logs) {
    if (l.type === "food") { t.kcal += l.kcal || 0; t.p += l.p || 0; t.c += l.c || 0; t.f += l.f || 0; }
    if (l.type === "ex") { t.ex += l.kcal || 0; t.min += l.min || 0; t.km += l.km || 0; }
    if (l.type === "water") t.water += l.ml || 0;
    if (l.type === "steps") t.steps += l.n || 0;
    if (l.type === "weight") t.weight = l.kg;
  }
  return t;
}

export const METRICS = { water: "Água", ex: "Treino", food: "Refeições" };
const S6 = [3, 7, 14, 30, 60, 100];
/** Temas das medalhas: metas e nome de cada nível. */
export const SETS = {
  water: { name: "Hidratação", unit: "dias seguidos a beber água", steps: S6, titles: ["Primeiras gotas", "Nascente", "Riacho", "Rio", "Maré alta", "Oceano"] },
  ex: { name: "Treino", unit: "dias seguidos a mexer-te", steps: S6, titles: ["Faísca", "Aquecimento", "Bom ritmo", "Força", "Titã", "Lenda"] },
  food: { name: "Alimentação", unit: "dias seguidos a registar refeições", steps: S6, titles: ["Semente", "Rebento", "Folha nova", "Horta", "Colheita", "Pomar"] },
  days: { name: "Presença", unit: "dias ativos", steps: [5, 15, 30, 60, 120, 365], titles: ["Chegada", "Rotina", "Hábito", "Pilar", "Rocha", "Um ano inteiro"] },
  social: { name: "Comunidade", unit: "amigos e grupos", steps: [1, 3, 5, 10], titles: ["Olá!", "Equipa", "Claque", "Comunidade"] },
  min: { name: "Resistência", unit: "minutos de treino", steps: [60, 300, 600, 1500, 3000, 6000], titles: ["1.ª hora", "5 horas", "10 horas", "25 horas", "50 horas", "100 horas"] },
  chat: { name: "Conversas", unit: "dias seguidos a falar com um amigo", steps: S6, titles: ["Olá outra vez", "Boa conversa", "Parceria", "Inseparáveis", "Elo forte", "Amizade de ferro"] },
  group: { name: "Participação", unit: "dias a participar em grupos", steps: [1, 5, 15, 30, 60, 100], titles: ["Primeira palavra", "Voz ativa", "Animador", "Motivador", "Capitão", "Porta-bandeira"] },
};
export function badges({ act = {}, totals = {}, friends = 0, groups = 0, chat = 0, talk = 0 }) {
  const v = { water: best(act.water || []), ex: best(act.ex || []), food: best(act.food || []), days: new Set(Object.values(act).flat()).size, social: friends + groups, min: totals.min || 0, chat, group: talk };
  return Object.entries(SETS).map(([key, b]) => ({ key, ...b, value: v[key], level: b.steps.filter((s) => v[key] >= s).length }));
}

/** Dias seguidos em que os dois amigos escreveram. Mantém-se até ao fim do dia seguinte. */
export const chatRun = (f, today = iso()) => f.runDay === today || f.runDay === shift(today, -1) ? f.run || 0 : 0;
export function chatNext(f, me, today = iso()) {
  const days = { ...(f.days || {}), [me]: today };
  if (f.runDay === today || !f.uids.every((u) => days[u] === today)) return { days };
  const run = f.runDay === shift(today, -1) ? (f.run || 0) + 1 : 1;
  return { days, run, runDay: today, best: Math.max(f.best || 0, run) };
}

export const CHALLENGES = {
  steps: ["Passos", "passos", 70000, "footprints"], km: ["Quilómetros", "km", 20, "map"],
  min: ["Minutos de treino", "min", 150, "dumbbell"], water: ["Dias com água", "dias", 7, "droplet"],
};
export function challengeValue(type, logs) {
  if (type === "water") return new Set(logs.filter((l) => l.type === "water").map((l) => l.date)).size;
  const t = sumDay(logs);
  return Math.round({ steps: t.steps, km: t.km, min: t.min }[type] * 10) / 10;
}

const BAD = ["merda", "porra", "caralho", "foda-se", "fodasse", "puta", "cabrão", "cabrao", "paneleiro"];
export const clean = (s) => BAD.reduce((t, w) => t.replace(new RegExp(w, "gi"), "•••"), String(s));
/** Quando é que a pessoa pode voltar a trocar o @. Devolve null se já puder. */
export const HANDLE_DAYS = 7;
export const handleFree = (at, now = Date.now()) => at && at + HANDLE_DAYS * 864e5 > now ? at + HANDLE_DAYS * 864e5 : null;
export const handle = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_.]/g, "").slice(0, 20);
export const trialLeft = (p, now = Date.now()) => {
  if (p.plan !== "trial") return null;
  const end = p.trialEnds || (p.paidAt || p.createdAt || now) + 7 * 864e5;
  return Math.ceil((end - now) / 864e5);
};
