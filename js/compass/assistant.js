/**
 * Vidambu Compass — Ask Sam retrieval assistant.
 * Retrieval-based: answers come only from approved knowledge sources.
 * Pure functions only.
 */

export const CRISIS_PATTERNS = [
  { pattern: /(kill|kill myself|suicid|self[- ]harm|end my life|want to die|hurt myself)/i, response: "I’m really glad you told me. You matter, and support is available right now. Please reach out to a trusted adult, your mentor, or a local crisis line immediately. If you are in immediate danger, contact emergency services or go to the nearest facility. You are not alone." },
  { pattern: /(abandon|running away|run away|leave home|escape)/i, response: "Thank you for sharing that. Feeling unsafe or wanting to leave home is serious. Please speak with a trusted adult, a teacher, or a local support service right away. If there is immediate danger, contact local emergency services or a crisis helpline." },
];

export const DISCLAIMER = "Ask Sam is an AI guide built on approved Sam Vidambu materials. It is not Sam Vidambu himself and cannot improvise his voice or invent his statements.";

export function isCrisis(text) {
  const value = String(text || "");
  return CRISIS_PATTERNS.some((entry) => entry.pattern.test(value));
}

/** Returns the fixed safety response for a crisis signal, or null. Never improvised. */
export function crisisResponse(text) {
  const value = String(text || "");
  const match = CRISIS_PATTERNS.find((entry) => entry.pattern.test(value));
  return match ? match.response : null;
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "what", "how", "should", "when", "where", "who", "why",
  "this", "that", "these", "those", "from", "into", "your", "you", "their", "they",
  "have", "has", "will", "can", "could", "would", "about", "there", "here", "then",
  "than", "also", "just", "not", "but", "its", "our", "out", "all", "any", "one", "two",
  "are", "was", "were", "been", "being", "does", "did", "doing", "much", "many", "some",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word));
}

function answerMatches(questionTokens, answer) {
  const answerText = `${answer.answer || ""} ${answer.question || ""}`.toLowerCase();
  const answerTokens = new Set(tokenize(answerText));
  const hits = questionTokens.filter((token) => answerTokens.has(token)).length;
  const coverage = questionTokens.length ? hits / questionTokens.length : 0;
  const answerLength = (answer.answer || "").split(/\s+/).filter(Boolean).length;
  return { coverage, answerLength };
}

export function retrieveAnswer(question, sources) {
  const tokens = tokenize(question);
  const allAnswers = [];
  (sources || []).forEach((source) => {
    (source.answers || []).forEach((answer) => {
      allAnswers.push({ source, answer });
    });
  });

  let best = null;
  let bestScore = 0;
  allAnswers.forEach(({ source, answer }) => {
    const { coverage, answerLength } = answerMatches(tokens, answer);
    // Coverage of the question's words is the primary signal. Answer length
    // only contributes a small tiebreaker once there is a real word overlap.
    const score = coverage * 10 + (coverage > 0 ? Math.min(answerLength, 12) / 60 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = { source, answer };
    }
  });

  const threshold = 2.5;
  if (!best || bestScore < threshold) {
    return {
      matched: false,
      answer: null,
      citations: [],
      source: null,
      fallback: "I could not find a confident answer in the approved Sam Vidambu materials for that question. Try rephrasing, browse the resource library, or ask a human mentor.",
    };
  }

  const citations = [{ sourceId: best.source.id, title: best.source.title, type: best.source.type }];
  return {
    matched: true,
    answer: best.answer.answer,
    citations,
    source: best.source,
    fallback: null,
  };
}

export function recommendResource(question, sources) {
  const tokens = tokenize(question);
  let best = null;
  let bestScore = -1;
  (sources || []).forEach((source) => {
    const text = `${source.title} ${source.summary}`.toLowerCase();
    const sourceTokens = tokenize(text);
    const hits = sourceTokens.filter((token) => tokens.includes(token)).length;
    if (hits > bestScore) {
      bestScore = hits;
      best = source;
    }
  });
  // A zero-overlap "recommendation" is worse than none: it implies relevance
  // that does not exist. Return null so the interface can point to a human.
  return bestScore > 0 ? best : null;
}
