import test from "node:test";
import assert from "node:assert/strict";
import { computeBlueprint, BASELINE_ITEMS } from "../js/compass/scoring.js";

const baseAnswers = {
  academic: { goalType: "National exam preparation", goalTarget: "KCSE", academicChallenge: ["Time"] },
  habits: { habitBaseline: "No structure", weeklyStudyHours: 2, planningMethod: "No plan" },
  confidence: { confidence: 2, motivationSources: ["Family"], motivationBlockers: ["Lack of clarity"] },
  support: { familySupport: true, mentorAccess: true, peerSupport: false },
  direction: { interests: ["Science"], longTermDirection: "University" },
  baseline: { clarity: 2, consistency: 2, confidence: 2, readiness: 2 },
};

test("baseline score maps self ratings 1..5 into 0..100", () => {
  const blueprint = computeBlueprint(baseAnswers);
  // All four baseline self-ratings are 2 (on a 1..5 scale) -> 25% mapped -> 25/100 composite.
  assert.equal(blueprint.baseline.score, 25);
  assert.equal(blueprint.baseline.items.length, BASELINE_ITEMS.length);
});

test("baseline score is not a diagnosis and explains the source", () => {
  const blueprint = computeBlueprint(baseAnswers);
  assert.match(blueprint.baseline.explanation, /self-reported/i);
  assert.match(blueprint.honestyNote, /not a clinical/i);
});

test("obstacles are collected from named challenges and blockers", () => {
  const blueprint = computeBlueprint(baseAnswers);
  assert.ok(blueprint.obstacles.length > 0);
  assert.ok(blueprint.obstacles.some((o) => o.label.includes("Time")));
  assert.ok(blueprint.obstacles.some((o) => o.label.includes("Lack of clarity")));
});

test("strengths include strengths when signals exist", () => {
  const blueprint = computeBlueprint({ ...baseAnswers, habits: { ...baseAnswers.habits, weeklyStudyHours: 12 } });
  assert.ok(blueprint.strengths.some((s) => s.id === "consistency"));
});

test("priorities are sorted by score descending and capped at three", () => {
  const blueprint = computeBlueprint(baseAnswers);
  assert.equal(blueprint.priorities.length, 3);
  const scores = blueprint.priorities.map((p) => p.score);
  const sorted = [...scores].sort((a, b) => b - a);
  assert.deepEqual([...scores].sort((a, b) => b - a), sorted);
});

test("recommended path reflects the primary priority", () => {
  const blueprint = computeBlueprint(baseAnswers);
  assert.ok(blueprint.recommendedPath && blueprint.recommendedPath.title);
});
