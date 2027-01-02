// Frases do treinador. Elogiam o que a pessoa fez de concreto, dão escolha e nunca castigam um dia falhado.
const pick = (l, seed) => l[Math.abs(seed) % l.length];
const d = (n) => `${n} ${n === 1 ? "dia" : "dias"}`;
const FOOD = {
  perder: [
    (n) => `Estás há ${d(n)} a registar o que comes. Se mantiveres este ritmo, de forma saudável, vais bem encaminhado para o teu objetivo.`,
    (n) => `${d(n)} seguidos. É isto que faz a diferença: ser regular, não ser perfeito.`,
    (n) => `Continuas firme há ${d(n)}. Perder gordura com calma é o que ajuda a mantê-la longe.`,
    (n) => `${d(n)} a cuidar do que comes. O plano é teu e estás a cumpri-lo.`,
  ],
  ganhar: [
    (n) => `${d(n)} seguidos a comer com intenção. Com treino e descanso, dás aos músculos o que precisam para crescer.`,
    (n) => `Estás há ${d(n)} a cumprir. É isso, continua assim: o músculo constrói-se um dia de cada vez.`,
    (n) => `${d(n)} de registos. Assim sabes que estás mesmo a comer o suficiente para crescer.`,
  ],
  manter: [
    (n) => `${d(n)} seguidos em equilíbrio. Isto já começa a ser o teu normal.`,
    (n) => `Estás há ${d(n)} a cuidar de ti. Continua ao teu ritmo.`,
  ],
};
const EX = {
  perder: ["Cada treino ajuda-te a manter o músculo enquanto perdes gordura.", "Mais um treino feito. A tua resistência agradece.", "Mexeste-te outra vez. É assim que o hábito fica."],
  ganhar: ["Treino a treino, o corpo adapta-se. Tenta mais uma repetição quando te sentires bem.", "Trabalho feito. Agora dorme bem: é a descansar que o músculo recupera.", "Mais um tijolo na construção. Continua assim."],
  manter: ["Mais um treino feito. Escolhe o próximo de que gostes mesmo.", "Corpo ativo, cabeça mais leve. Boa escolha."],
};
const WATER = ["Copo a copo, isto já é um hábito.", "O teu corpo agradece cada copo.", "Boa. Deixa a garrafa à vista e o próximo vem sozinho."];
const START = ["Começa pequeno: um copo de água já conta.", "Não precisas de um dia perfeito. Escolhe uma coisa e regista-a.", "O primeiro registo é o mais difícil. Depois vai sozinho."];

/** Escolhe a frase para agora. x: { goal, streaks, done, hour, kcal, target, protein, proteinTarget, gap, trains, near, seed } */
export function coach(x) {
  const s = x.streaks || {}, g = FOOD[x.goal] ? x.goal : "manter";
  if (x.gap >= 2 && x.gap < 400) return { k: "days", t: `Que bom ver-te de volta! ${d(x.gap)} de pausa não apagam o que já fizeste. Recomeça com um copo de água.` };
  if (x.hour >= 20 && x.kcal > 0 && x.kcal < x.target * 0.6) return { k: "food", t: `Ainda tens margem para comer hoje. Comer o suficiente também faz parte do plano.` };
  if (x.near) return { k: x.near.key, t: `Falta só ${x.near.left === 1 ? "1 dia" : d(x.near.left)} para a insígnia “${x.near.title}”. Estás quase lá!` };
  const l = [];
  if (s.food >= 3) l.push({ k: "food", t: pick(FOOD[g], x.seed)(s.food) });
  if (x.trains >= 2) l.push({ k: "ex", t: `${x.trains} treinos esta semana. ${pick(EX[g], x.seed)}` });
  if (s.water >= 3) l.push({ k: "water", t: `${d(s.water)} seguidos a beber água. ${pick(WATER, x.seed)}` });
  if (x.proteinTarget && x.protein >= x.proteinTarget) l.push({ k: "food", t: "Meta de proteína cumprida. Boa ajuda para os teus músculos." });
  return l.length ? pick(l, x.seed) : { k: "days", t: pick(START, x.seed) };
}
/** Texto da celebração quando se ganha uma medalha. */
export function praise(key, value, goal, seed = 0) {
  const g = EX[goal] ? goal : "manter";
  return ({
    water: `Bebeste água ${d(value)} seguidos. ${pick(WATER, seed)}`,
    ex: `Treinaste ${d(value)} seguidos. ${pick(EX[g], seed)}`,
    food: pick(FOOD[g], seed)(value),
    days: `Já abriste espaço para ti em ${d(value)}. Isto é dedicação.`,
    social: "Treinar com outras pessoas dá outra vontade. Puxem uns pelos outros!",
    chat: `Falaram ${d(value)} seguidos. Puxarem um pelo outro faz toda a diferença.`,
    group: "A tua voz anima o grupo. Continua a aparecer!",
    min: `${Math.round(value / 60)} ${Math.round(value / 60) === 1 ? "hora" : "horas"} de treino no total. Olha o que já fizeste!`,
  })[key];
}
