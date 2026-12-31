import test from "node:test";
import assert from "node:assert/strict";
import { coach, praise } from "../src/coach.js";
import { chatNext, chatRun, badges, SETS } from "../src/calc.js";
import { productCode } from "../src/code.js";
const x = { goal: "perder", streaks: { food: 10, water: 0, ex: 0 }, hour: 12, kcal: 900, target: 2000, gap: 0, trains: 0, seed: 0 };
test("treinador: fala da sequência, acolhe quem volta e não festeja comer pouco", () => {
  assert.match(coach(x).t, /10 dias/);
  assert.match(coach({ ...x, gap: 3 }).t, /3 dias de pausa não apagam/);
  assert.match(coach({ ...x, hour: 21, kcal: 500 }).t, /margem para comer/);
  assert.match(coach({ ...x, near: { key: "water", title: "Nascente", left: 1 } }).t, /Falta só 1 dia/);
  for (const g of ["perder", "ganhar", "manter", undefined]) for (const k of Object.keys(SETS)) assert.ok(praise(k, 7, g, 1));
});
test("conversas: conta só quando os dois escrevem no mesmo dia", () => {
  let f = { uids: ["a", "b"] };
  f = { ...f, ...chatNext(f, "a", "2026-12-30") }; assert.equal(chatRun(f, "2026-12-30"), 0);
  f = { ...f, ...chatNext(f, "b", "2026-12-30") }; assert.equal(chatRun(f, "2026-12-30"), 1);
  f = { ...f, ...chatNext(f, "a", "2026-12-31") }; f = { ...f, ...chatNext(f, "b", "2026-12-31") }; f = { ...f, ...chatNext(f, "b", "2026-12-31") };
  assert.equal(chatRun(f, "2027-01-01"), 2); assert.equal(chatRun(f, "2027-01-02"), 0); assert.equal(f.best, 2);
});
test("cada tema tem tantos nomes como níveis", () => { for (const s of Object.values(SETS)) assert.equal(s.steps.length, s.titles.length); assert.equal(badges({ chat: 3, talk: 1 }).find((b) => b.key === "chat").level, 1); });
test("código dentro de um QR de produto", () => {
  assert.equal(productCode("5601312047001"), "5601312047001");
  assert.equal(productCode("https://id.gs1.org/01/05601312047001/10/ABC"), "5601312047001");
  assert.equal(productCode("https://exemplo.pt/promo"), null);
});
