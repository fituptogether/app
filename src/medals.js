// Insígnias desenhadas para a FitUpTogether: objetos fortes, uma cor por insígnia, com luz e sombra.
const P = {
  pink: ["#ffc9ea", "#f58ad0", "#d054a8", "#5f174c"], red: ["#ffbcc0", "#f2707f", "#c83d55", "#560d1f"], orange: ["#ffdcab", "#ff9f4a", "#e06d1d", "#582300"], yellow: ["#fff2b0", "#ffcf45", "#e39d14", "#573600"], lime: ["#e9fbae", "#b0e04a", "#76b020", "#2a4304"],
  green: ["#c0f8d7", "#58d693", "#23a068", "#073a26"], teal: ["#bdf6f0", "#4fcfc4", "#1d9a96", "#05383c"], sky: ["#d6f1ff", "#6cc6ff", "#2c94e6", "#093460"], blue: ["#cbdbff", "#6b96ff", "#3c62e0", "#0f1c5c"], violet: ["#e3d5ff", "#a582f7", "#7447d6", "#280f5e"], off: ["#eef2ef", "#ccd6cf", "#aebab2", "#84928a"],
};
const f = (d, c, x = "") => `<path d="${d}" fill="${c}" ${x}/>`, r = (x, y, w, h, q, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${c}"/>`, o = (x, y, q, c) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`;
const k = (d, c, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const t = (a, s) => `<g transform="${a}">${s}</g>`;
/** Forma com sombra: repete o desenho por baixo e recorta a luz por cima. */
let n = 0;
const solid = (d, [l, m, s], cut, light) => { const id = `i${++n}`; return `<clipPath id="${id}"><path d="${d}"/></clipPath>${f(d, m)}<g clip-path="url(#${id})">${cut ? f(cut, s) : ""}${light ? k(light, l, 5) : ""}</g>`; };
const D = {
  drop: (c) => solid("M32 3C41 17 55 27 55 40A23 23 0 0 1 9 40C9 27 23 17 32 3Z", c, "M44 14C52 36 40 56 10 50V70H64V14Z", "M18 40C18 32 23 26 28 20") + k("M21 43q5.5-6 11 0t11 0", c[3], 5),
  bottle: (c) => r(23, 2, 18, 11, 4, c[3]) + r(26, 11, 12, 8, 1, c[2]) + solid("M26 16H38C46 16 50 22 50 29V51A10 10 0 0 1 40 61H24A10 10 0 0 1 14 51V29C14 22 18 16 26 16Z", c, "M41 10V64H60V10Z", "M21 28V32") + r(14, 34, 36, 15, 0, c[0]) + f("M32 35.500c3 4 5 5 5 8a5 5 0 0 1-10 0c0-3 2-4 5-8Z", c[3]),
  wave: (c) => solid("M3 50C3 23 19 7 39 7 52 7 61 15 61 26 54 19 45 20 44 28 43 37 52 41 61 41V52A8 8 0 0 1 53 60H11A8 8 0 0 1 3 52Z", c, "M0 51C10 43 19 53 30 48S48 51 64 45V64H0Z", "M13 36C16 24 25 16 36 15") + k("M12 55H26M36 55H50", c[3], 4),
  shoe: (c) => solid("M5 20C10 25 17 23 21 16L28 11 38 27C43 34 60 34 60 47V50H5Z", c, "M0 16C6 34 16 42 34 44L64 45V54H0Z", "M12 28C15 28 18 27 20 25") + k("M27 25 33 21M31 31.5 37 27.5", c[0], 4) + r(3, 46, 58, 11, 5.5, c[3]),
  dumb: (c) => t("rotate(-38 32 32)", r(18, 27, 28, 10, 2, c[3]) + r(1, 22, 9, 20, 4, c[2]) + r(54, 22, 9, 20, 4, c[2]) + r(7, 13, 14, 38, 5, c[1]) + r(43, 13, 14, 38, 5, c[1]) + r(15, 13, 6, 38, 3, c[2]) + r(51, 13, 6, 38, 3, c[2]) + r(10, 18, 4, 14, 2, c[0]) + r(46, 18, 4, 14, 2, c[0])),
  sword: (c) => t("rotate(45 32 32)", f("M24 3 32-8 40 3V38H24Z", c[0]) + f("M32-8 40 3V38H32Z", c[1]) + k("M32 6V32", c[2], 3) + r(28, 42, 8, 18, 3, c[2]) + r(13, 37, 38, 9, 4.5, c[3]) + o(32, 63, 6, c[1])),
  carrot: (c) => t("rotate(38 32 32)", f("M32 22C22 16 19 6 22-2 28 0 31 5 32 9 33 4 37-1 43-2 45 7 41 17 32 22Z", c[3]) + solid("M16 25C18 16 46 16 48 25 50 40 40 60 32 68 24 60 14 40 16 25Z", c, "M36 14C42 36 36 56 28 70H60V14Z", "M23 27V33") + k("M41 34H48M16 42H23M36 50H43", c[3], 4)),
  apple: (c) => k("M32 18C32 11 34 7 38 4", c[3], 5) + f("M36 12C40 3 50 2 55 5 52 14 43 17 36 12Z", c[2]) + solid("M32 19C39 13 58 13 58 33 58 48 47 61 39 61 36 61 34 59 32 59S28 61 25 61C17 61 6 48 6 33 6 13 25 13 32 19Z", c, "M48 10C54 40 38 54 14 52V66H64V10Z", "M15 34C15 29 17 26 21 25"),
  bowl: (c) => o(18, 22, 11, c[2]) + o(47, 22, 10, c[2]) + o(33, 16, 13, c[1]) + k("M28 14C30 11 33 10 36 10", c[0], 4) + solid("M5 33H59C59 47 50 60 40 60H24C14 60 5 47 5 33Z", c, "M44 30C44 46 36 54 16 56V64H64V30Z", "") + r(1, 28, 62, 9, 4.5, c[3]) + k("M16 45C18 49 20 51 23 53", c[0], 4),
  cal: (c) => solid("M16 9H48A11 11 0 0 1 59 20V48A11 11 0 0 1 48 59H16A11 11 0 0 1 5 48V20A11 11 0 0 1 16 9Z", c, "M48 5C52 38 38 52 4 51V64H64V5Z", "") + f("M5 25V20A11 11 0 0 1 16 9H48A11 11 0 0 1 59 20V25Z", c[3]) + r(16, 3, 7, 14, 3.5, c[0]) + r(41, 3, 7, 14, 3.5, c[0]) + k("M21 41 29 49 44 34", c[3], 6.5),
  flame: (c) => solid("M33 2C37 17 55 23 55 41A23 23 0 0 1 9 41C9 31 14 25 20 20 20 27 22 31 26 32 26 21 26 11 33 2Z", c, "M42 8C56 38 40 58 10 52V68H64V8Z", "M17 40C17 36 18 33 20 31") + f("M33 34C35 41 43 43 43 51A11 11 0 0 1 21 51C21 43 30 42 33 34Z", c[0]) + f("M32 46C33 50 37 51 37 55A5 5 0 0 1 27 55C27 51 31 50 32 46Z", c[3]),
  crown: (c) => solid("M5 19 19 30 32 9 45 30 59 19 54 47H10Z", c, "M40 8 34 50H64V8Z", "M14 32 16 40") + r(8, 44, 48, 13, 5, c[3]) + o(32, 9, 6, c[0]) + o(6, 18, 5, c[0]) + o(58, 18, 5, c[0]) + f("m32 46 5 4.5-5 4.5-5-4.500Z", c[1]) + o(18, 50.5, 2.6, c[1]) + o(46, 50.5, 2.6, c[1]),
  duo: (c) => o(45, 20, 10, c[2]) + f("M30 58C30 42 36 35 45 35S62 42 62 53A5 5 0 0 1 57 58Z", c[2]) + o(23, 18, 13, c[1]) + k("M16 17C17 13 19 11 22 11", c[0], 4) + solid("M2 53C2 41 10 35 23 35S44 41 44 53A6 6 0 0 1 38 59H8A6 6 0 0 1 2 53Z", c, "M36 32C36 48 26 53 2 53V64H50V32Z", "") + k("M18 18v1M28 18v1", c[3], 4),
  heart: (c) => solid("M32 59C14 46 4 35 4 22A15 15 0 0 1 32 16 15 15 0 0 1 60 22C60 35 50 46 32 59Z", c, "M50 4C58 28 42 46 16 46L30 66H66V4Z", "M12 23C12 18 15 15 19 15") + k("M15 33H24L28 25 35 41 39 33H49", c[3], 4.5),
  star: (c) => solid("M32 4 40.5 21.5 60 24 46 37.5 49.5 57 32 47.5 14.5 57 18 37.5 4 24 23.5 21.500Z", c, "M36 2C48 30 36 46 12 50V66H64V2Z", "M19 27 25 26") + k("M25 32v3M39 32v3", c[3], 5),
  watch: (c) => r(25, 1, 14, 8, 3, c[3]) + r(29, 6, 6, 8, 0, c[2]) + t("rotate(42 32 37)", r(28, 6, 8, 8, 3, c[2])) + solid("M32 11A25 25 0 1 1 31.9 11Z", c, "M50 14C58 40 38 58 12 52V68H64V14Z", "") + o(32, 36, 17, c[0]) + k("M32 26V36L40 41", c[3], 5.5),
  glass: (c) => solid("M15 9H49C49 23 38 25 38 32S49 41 49 55H15C15 41 26 39 26 32S15 23 15 9Z", c, "M36 6C44 20 32 30 32 34S46 46 40 60H60V6Z", "M21 15C22 19 24 21 26 23") + f("M20 53C22 45 28 44 32 39 36 44 42 45 44 53Z", c[0]) + r(9, 2, 46, 10, 5, c[3]) + r(9, 52, 46, 10, 5, c[3]),
  rocket: (c) => t("rotate(45 32 32)", f("M24 50H40L32 68Z", c[0]) + f("M19 30 6 44V54L22 48Z", c[2]) + f("M45 30 58 44V54L42 48Z", c[2]) + solid("M32-6C46 6 48 28 44 50H20C16 28 18 6 32-6Z", c, "M36-8C44 14 40 36 34 52H60V-8Z", "M25 14C25 10 26 7 28 4") + o(32, 22, 8.5, c[3]) + o(32, 22, 4, c[0])),
  bubble: (c) => solid("M20 6H44A17 17 0 0 1 61 23V29A17 17 0 0 1 44 46H33L17 60V45.700A17 17 0 0 1 3 29V23A17 17 0 0 1 20 6Z", c, "M50 2C54 28 40 38 0 36V66H64V2Z", "M12 22C13 18 16 15 20 15") + o(20, 27, 4.2, c[3]) + o(32, 27, 4.2, c[3]) + o(44, 27, 4.2, c[3]),
  plane: (c) => f("M3 29 61 4 47 57 32 43 24 58 21 38Z", c[2], 'stroke="' + c[2] + '" stroke-width="3" stroke-linejoin="round"') + f("M3 29 61 4 21 38Z", c[0], 'stroke="' + c[0] + '" stroke-width="3" stroke-linejoin="round"') + f("M61 4 47 57 28 40Z", c[1], 'stroke="' + c[1] + '" stroke-width="3" stroke-linejoin="round"') + f("M21 38 61 4 28 41 24 58Z", c[3]),
  gem: (c) => f("M15 7H49L62 25 32 60 2 25Z", c[1], 'stroke="' + c[1] + '" stroke-width="4" stroke-linejoin="round"') + f("M44 25H62L32 60Z", c[2]) + f("M15 7H32L20 25H2Z", c[0]) + f("M32 7H49L62 25H44Z", c[1]) + f("M20 25H44L32 60Z", c[3], 'opacity=".55"') + f("M32 7 44 25H20Z", c[0], 'opacity=".6"'),
  hash: (c) => solid("M32 4A28 28 0 1 1 31.9 4Z", c, "M52 4C62 34 42 58 8 52V68H68V4Z", "M12 30C13 22 18 16 25 13") + k("M27 19 23 45M41 19 37 45M19 27H46M18 37H45", c[3], 5.5),
  horn: (c) => r(14, 38, 12, 22, 5, c[3]) + solid("M8 22H22L48 7V53L22 40H8A5 5 0 0 1 3 35V27A5 5 0 0 1 8 22Z", c, "M0 33H60V60H0Z", "M10 28H20") + r(44, 4, 9, 52, 4.5, c[3]) + k("M58 22C61 26 61 34 58 38", c[1], 4),
  flag: (c) => r(8, 3, 8, 58, 4, c[3]) + solid("M16 9C26 3 36 15 56 8 52 16 52 26 58 38 38 46 28 34 16 41Z", c, "M46 2C46 24 36 30 14 31V50H64V2Z", "M23 16C27 15 30 16 33 17") + f("m35 17 3 5.5 6 .8-4.4 4.2 1 6-5.6-2.9-5.5 2.9 1-6-4.3-4.2 6-.8Z", c[0]),
};
const T = {
  water: [["drop", "sky"], ["drop", "blue"], ["bottle", "teal"], ["bottle", "blue"], ["wave", "sky"], ["wave", "violet"]],
  ex: [["shoe", "orange"], ["shoe", "red"], ["dumb", "yellow"], ["dumb", "orange"], ["sword", "red"], ["sword", "pink"]],
  food: [["carrot", "orange"], ["carrot", "lime"], ["apple", "green"], ["apple", "red"], ["bowl", "lime"], ["bowl", "teal"]],
  days: [["cal", "pink"], ["cal", "violet"], ["flame", "orange"], ["flame", "red"], ["crown", "yellow"], ["crown", "violet"]],
  social: [["duo", "green"], ["duo", "blue"], ["heart", "pink"], ["star", "yellow"]],
  min: [["watch", "teal"], ["watch", "blue"], ["glass", "yellow"], ["glass", "pink"], ["rocket", "violet"], ["rocket", "red"]],
  chat: [["bubble", "pink"], ["bubble", "violet"], ["plane", "sky"], ["plane", "green"], ["gem", "teal"], ["gem", "pink"]],
  group: [["hash", "green"], ["hash", "blue"], ["horn", "orange"], ["horn", "violet"], ["flag", "red"], ["flag", "yellow"]],
};
const spark = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z" fill="${c}"/>`;
/** Insígnia de um tema e nível (1 a 6). Com nível 0 mostra a primeira, por ganhar. */
export function medal(kind, level, size = 72) {
  const l = T[kind], [shape, hue] = l[Math.min(Math.max(level, 1), l.length) - 1], c = P[level ? hue : "off"], up = level && level % 2 === 0;
  return `<svg class="medal" xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 76 76" width="${size}" height="${size}" aria-hidden="true">${D[shape](c)}${up ? spark(62, 5, 9, c[0]) + spark(50, -2, 4.5, c[1]) : ""}</svg>`;
}
export const locked = (kind, level, size = 72) => { const [shape] = T[kind][level - 1]; return `<svg class="medal" viewBox="-6 -6 76 76" width="${size}" height="${size}" aria-hidden="true">${D[shape](P.off)}</svg>`; };
export const TIER = ["", "Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5", "Nível 6"];
export const HUE = (kind, level) => P[T[kind][Math.max(level, 1) - 1][1]];
export const LEVELS_OF = (kind) => T[kind].length;
