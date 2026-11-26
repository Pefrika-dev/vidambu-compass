import test from "node:test";
import assert from "node:assert/strict";
import { retrieveAnswer, isCrisis, crisisResponse, recommendResource, DISCLAIMER } from "../js/compass/assistant.js";

const sources = [
  {
    id: "ai-sam-1",
    title: "Sam Vidambu — Study system principles (approved excerpt)",
    type: "transcript",
    summary: "A guide to spaced repetition, weekly planning and exam preparation.",
    answers: [
      { id: "ai-q1", question: "How should a student plan their studies?", answer: "Start with a clear goal, break it into weekly actions, and review every week." },
      { id: "ai-q2", question: "How important is consistency?", answer: "Consistency beats intensity. Small daily actions compound into large results." },
    ],
  },
  {
    id: "ai-sam-2",
    title: "Sam Vidambu — Motivation and discipline excerpt (approved)",
    type: "article",
    answers: [
      { id: "ai-q4", question: "What should a student do when motivation drops?", answer: "Return to the smallest daily action and let discipline take over." },
    ],
  },
];

test("retrieval finds an approved answer with citations", () => {
  const result = retrieveAnswer("How important is consistency?", sources);
  assert.equal(result.matched, true);
  assert.ok(result.answer);
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].sourceId, "ai-sam-1");
});

test("retrieval falls back when nothing is confident enough", () => {
  const result = retrieveAnswer("What is the meaning of life in particles?", sources);
  assert.equal(result.matched, false);
  assert.ok(result.fallback);
  assert.deepEqual(result.citations, []);
});

test("crisis language is detected and answered with care", () => {
  assert.equal(isCrisis("I want to hurt myself tonight"), true);
  assert.equal(isCrisis("How do I study for exams?"), false);
});

test("crisis response comes from the fixed approved safety script", () => {
  const response = crisisResponse("I want to end my life");
  assert.ok(response);
  assert.match(response, /trusted adult/i);
  assert.match(response, /emergency services/i);
  assert.equal(crisisResponse("How do I revise?"), null);
});

test("resource recommendation returns a best-effort match", () => {
  const result = recommendResource("spaced repetition for exams", sources);
  assert.ok(result);
  assert.equal(result.id, "ai-sam-1");
});

test("resource recommendation refuses an unrelated topic", () => {
  const result = recommendResource("what is the capital of france", sources);
  assert.equal(result, null);
});

test("assistant carries an honesty disclaimer", () => {
  assert.ok(DISCLAIMER.length > 10);
  assert.match(DISCLAIMER, /not Sam Vidambu/i);
});
