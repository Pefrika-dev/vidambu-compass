import test from "node:test";
import assert from "node:assert/strict";
import {
  bandForGrade, targetGap, prioritiseSubjects, weeklyAllocation,
  buildRevisionPlan, formatPlanText,
} from "../js/compass/planner.js";

const bands = [
  { grade: "A", min: 80, max: 100, points: 12 },
  { grade: "B", min: 65, max: 69, points: 9 },
  { grade: "C", min: 50, max: 54, points: 6 },
  { grade: "D", min: 35, max: 39, points: 3 },
];

test("grade lookup is exact and safe", () => {
  assert.equal(bandForGrade(bands, "B").points, 9);
  assert.equal(bandForGrade(bands, "Z"), null);
});

test("target gap measures points and midpoint movement", () => {
  const gap = targetGap(bands, "C", "A");
  assert.equal(gap.pointGap, 6);
  assert.equal(gap.midpointGap, 38);
  assert.equal(targetGap(bands, "C", "Z"), null);
});

test("subjects are prioritised weakest first with invalid scores removed", () => {
  const ordered = prioritiseSubjects([
    { name: "Maths", score: 42 },
    { name: "English", score: 71 },
    { name: "Broken", score: null },
  ]);
  assert.deepEqual(ordered.map((item) => item.name), ["Maths", "English"]);
  assert.equal(ordered[0].priority, 1);
});

test("weekly hours favour the weakest subject", () => {
  const allocation = weeklyAllocation([
    { name: "Maths", score: 40 },
    { name: "English", score: 70 },
  ], 8);
  assert.equal(allocation.length, 2);
  assert.ok(allocation[0].hoursPerWeek >= allocation[1].hoursPerWeek);
  assert.equal(allocation.reduce((sum, item) => sum + item.hoursPerWeek, 0), 8);
});

test("revision plan carries an honest caveat and checkpoints", () => {
  const plan = buildRevisionPlan({
    currentGrade: "C",
    targetGrade: "B",
    bands,
    subjects: [{ name: "Maths", score: 48 }],
    hoursPerWeek: 6,
    weeks: 8,
    system: "kcse",
  });
  assert.equal(plan.pointGap, 3);
  assert.equal(plan.weeks, 8);
  assert.ok(plan.caveat.includes("KNEC"));
  assert.equal(plan.checkpoints.length, 4);
});

test("plan text never promises a grade", () => {
  const plan = buildRevisionPlan({
    currentGrade: "D", targetGrade: "A", bands,
    subjects: [{ name: "Maths", score: 40 }], system: "cbe",
  });
  const text = formatPlanText(plan, { name: "Amani", targetLabel: "EE" });
  assert.match(text, /Amani/);
  assert.match(text, /not a prediction/);
  assert.match(text, /KICD/);
});
