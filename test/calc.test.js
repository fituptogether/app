import test from "node:test";
import assert from "node:assert/strict";
import { targets, streak, best, shift, monday, burn, sumDay, badges, challengeValue, clean, handle, handleFree, trialLeft, iso } from "../src/calc.js";

test("metas: défice moderado e macros batem com as calorias", () => {
  const p = { weight: 80, height: 180, birth: 2000, sex: "m", activity: "media" };
  const a = targets({ ...p, goal: "manter" }, 2026), b = targets({ ...p, goal: "perder" }, 2026), c = targets({ ...p, goal: "ganhar" }, 2026);
  assert.ok(b.kcal < a.kcal && a.kcal < c.kcal);
  assert.ok(a.kcal - b.kcal <= 510);
  for (const t of [a, b, c]) assert.ok(Math.abs(t.p * 4 + t.c * 4 + t.f * 9 - t.kcal) < 15);
});
test("metas: menores de idade e peso baixo nunca ficam em défice", () => {
  const y = { weight: 60, height: 170, birth: 2011, sex: "f", activity: "leve" };
  assert.equal(targets({ ...y, goal: "perder" }, 2026).kcal, targets({ ...y, goal: "manter" }, 2026).kcal);
  assert.match(targets({ ...y, goal: "perder" }, 2026).note, /18 anos/);
  const t = targets({ weight: 45, height: 170, birth: 1995, sex: "f", activity: "leve", goal: "perder" }, 2026);
  assert.match(t.note, /abaixo/);
  assert.ok(t.kcal >= 1200);
});
test("streak: hoje em falta não quebra, ontem em falta quebra", () => {
  assert.equal(streak(["2026-12-28", "2026-12-29"], "2026-12-30"), 2);
  assert.equal(streak(["2026-12-28", "2026-12-29", "2026-12-30"], "2026-12-30"), 3);
  assert.equal(streak(["2026-12-27", "2026-12-28"], "2026-12-30"), 0);
  assert.equal(streak([], "2026-12-30"), 0);
});
test("streak atravessa mês, ano e mudança da hora", () => {
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
  assert.equal(shift("2027-03-28", 1), "2027-03-29");
  assert.equal(shift("2026-10-25", 1), "2026-10-26");
  assert.equal(streak(["2026-12-31", "2027-01-01", "2027-01-02"], "2027-01-02"), 3);
  assert.equal(monday("2027-01-03"), "2026-12-28");
});
test("melhor sequência", () => assert.equal(best(["2026-01-01", "2026-01-02", "2026-01-05", "2026-01-06", "2026-01-07", "2026-01-07"]), 3));
test("totais do dia e gasto", () => {
  assert.equal(burn("corrida", 30, 70), 331);
  const t = sumDay([{ type: "food", kcal: 200, p: 10 }, { type: "water", ml: 250 }, { type: "water", ml: 500 }, { type: "ex", kcal: 100, min: 20, km: 3 }, { type: "steps", n: 5000 }]);
  assert.deepEqual([t.kcal, t.water, t.ex, t.km, t.steps], [200, 750, 100, 3, 5000]);
});
test("conquistas e desafios", () => {
  const b = badges({ act: { water: ["2026-01-01", "2026-01-02", "2026-01-03"] }, friends: 1 });
  assert.equal(b.find((x) => x.key === "water").level, 1);
  assert.equal(b.find((x) => x.key === "social").level, 1);
  assert.equal(challengeValue("water", [{ type: "water", date: "a", ml: 1 }, { type: "water", date: "a", ml: 1 }, { type: "water", date: "b", ml: 1 }]), 2);
});
test("texto e plano", () => {
  assert.equal(handle("@João Silva!"), "joaosilva");
  assert.equal(clean("que merda"), "que •••");
  assert.equal(trialLeft({ plan: "trial", trialEnds: 10 * 864e5 }, 7 * 864e5), 3);
  assert.equal(trialLeft({ plan: "month" }), null);
  assert.match(iso(), /^\d{4}-\d\d-\d\d$/);
});

test("o @ só se troca de 7 em 7 dias", () => {
  const t = Date.UTC(2027, 0, 2);
  assert.equal(handleFree(undefined, t), null);
  assert.equal(handleFree(t, t + 6 * 864e5), t + 7 * 864e5);
  assert.equal(handleFree(t, t + 7 * 864e5), null);
});
