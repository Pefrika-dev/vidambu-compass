import test from "node:test";
import assert from "node:assert/strict";
import { generateProgram, getWeek, dailyThree, missedActionCount, applyMentorFeedback, computeNextStep, defaultReflection } from "../js/compass/plan.js";
import { computeBlueprint } from "../js/compass/scoring.js";

const curriculum = Array.from({ length: 12 }, (_, index) => ({
  week: index + 1,
  theme: `Theme ${index + 1}`,
  actions: [
    { id: `w${index + 1}-a1`, title: `Action A for week ${index + 1}` },
    { id: `w${index + 1}-a2`, title: `Action B for week ${index + 1}` },
    { id: `w${index + 1}-a3`, title: `Action C for week ${index + 1}` },
  ],
  reflection: `Reflection for week ${index + 1}`,
}));

test("program generates twelve weeks with three actions each", () => {
  const blueprint = computeBlueprint({
    academic: { goalType: "National exam preparation", goalTarget: "KCSE", academicChallenge: ["Time"] },
    habits: { habitBaseline: "No structure", weeklyStudyHours: 2, planningMethod: "No plan" },
    confidence: { confidence: 2, motivationSources: [], motivationBlockers: [] },
    support: { familySupport: true, mentorAccess: true, peerSupport: false },
    direction: { interests: [], longTermDirection: "Undecided" },
    baseline: { clarity: 2, consistency: 2, confidence: 2, readiness: 2 },
  });
  const program = generateProgram(blueprint, curriculum);
  assert.equal(program.weeks.length, 12);
  assert.equal(program.durationWeeks, 12);
  assert.ok(program.weeks.every((week) => week.actions.length === 3));
});

test("getWeek returns the requested week", () => {
  const program = generateProgram(computeBlueprint({
    academic: {}, habits: {}, confidence: {}, support: {}, direction: {}, baseline: {},
  }), curriculum);
  const week = getWeek(program, 4);
  assert.equal(week.week, 4);
  assert.equal(week.reflectionPrompt, "Reflection for week 4");
});

test("dailyThree returns pending actions in priority order", () => {
  const result = dailyThree(
    [
      { id: "w1-a1", title: "A" },
      { id: "w1-a2", title: "B" },
      { id: "w1-a3", title: "C" },
    ],
    ["w1-a1"]
  );
  assert.equal(result.length, 2);
  assert.equal(result[0].id, "w1-a2");
});

test("dailyThree returns empty list when all actions complete", () => {
  const result = dailyThree([{ id: "w1-a1", title: "A" }], ["w1-a1"]);
  assert.deepEqual(result, []);
});

test("missed actions are counted only in earlier weeks", () => {
  const program = generateProgram(computeBlueprint({
    academic: {}, habits: {}, confidence: {}, support: {}, direction: {}, baseline: {},
  }), curriculum);
  const completions = {
    "w1-a1": { week: 1 }, "w1-a2": { week: 1 }, "w1-a3": { week: 1 },
    "w2-a1": { week: 2 }, "w2-a2": { week: 2 },
    "w3-a1": { week: 3 },
  };
  // Week 2 has one leftover action; week 3 is in progress and not counted as missed.
  assert.equal(missedActionCount(program, completions, 3), 1);
});

test("mentor feedback can add a depth action", () => {
  const week = getWeek(generateProgram(computeBlueprint({
    academic: {}, habits: {}, confidence: {}, support: {}, direction: {}, baseline: {},
  }), curriculum), 3);
  const result = applyMentorFeedback(week, { adjustment: "increase", depth: "Add a timed practice test." });
  assert.equal(result.actions.length, 4);
  assert.match(result.actions[3].title, /practice test/i);
});

test("mentor feedback can reduce the load of a cycle", () => {
  const week = getWeek(generateProgram(computeBlueprint({
    academic: {}, habits: {}, confidence: {}, support: {}, direction: {}, baseline: {},
  }), curriculum), 3);
  const result = applyMentorFeedback(week, { adjustment: "decrease" });
  assert.equal(result.actions.length, 2);
  assert.match(result.note, /lighter load/i);
});

test("next step defers to mentor depth feedback when requested", () => {
  const result = computeNextStep({
    currentWeek: 3,
    missedCount: 0,
    feedback: { adjustment: "increase", depth: "Add spaced repetition." },
    priorities: [{ area: "habits", label: "Study habits and time management", score: 80 }],
  });
  assert.equal(result.source, "mentor-feedback");
  assert.match(result.action, /spaced repetition/i);
});

test("next step suggests catch-up after missed actions", () => {
  const result = computeNextStep({ currentWeek: 5, missedCount: 2, feedback: null, priorities: [] });
  assert.equal(result.source, "self-monitoring");
});

test("next step lightens the plan after a hard self-rated week", () => {
  const result = computeNextStep({
    currentWeek: 4,
    missedCount: 0,
    feedback: null,
    priorities: [{ area: "habits", label: "Study habits", score: 80 }],
    difficulty: 2,
  });
  assert.equal(result.source, "self-monitoring");
  assert.match(result.action, /shrink/i);
});

test("next step responds to overwhelm language in a reflection", () => {
  const result = computeNextStep({
    currentWeek: 4,
    missedCount: 0,
    feedback: null,
    priorities: [],
    reflection: "I felt overwhelmed and could not cope this week.",
  });
  assert.match(result.action, /reduce today/i);
});

test("reflection defaults exist for all weeks", () => {
  assert.equal(typeof defaultReflection(7), "string");
  assert.ok(defaultReflection(7).length > 0);
});
