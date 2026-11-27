/**
 * Vidambu Compass — pure scoring engine.
 * Turns Clarity Assessment answers into a Student Blueprint.
 * Pure functions only: no DOM, no storage. Easy to test and reuse.
 */

export const BASELINE_ITEMS = [
  { id: "clarity", label: "Clarity of goal", weight: 0.25 },
  { id: "consistency", label: "Consistency of study", weight: 0.25 },
  { id: "confidence", label: "Confidence", weight: 0.25 },
  { id: "readiness", label: "Readiness to start", weight: 0.25 },
];

export const PRIORITY_AREA_LABELS = {
  academic: "Academic goals and challenges",
  habits: "Study habits and time management",
  confidence: "Confidence and motivation",
  support: "Support systems",
  direction: "Interests and long-term direction",
};

const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

function ratingToPercent(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const normalized = (numeric - 1) / 4; // 1..5 -> 0..1
  return clamp(Math.round(normalized * 100));
}

function areaScore(input) {
  switch (input.area) {
    case "academic": {
      const challenges = input.value || [];
      const clarityPenalty = input.goalClarity ? 0 : 18;
      const challengePenalty = clamp(14 - challenges.length * 4, 0, 14);
      return clamp(58 + clarityPenalty + challengePenalty + (input.challengeSeverity ? 8 : 0));
    }
    case "habits": {
      const hours = Number(input.hours) || 0;
      const routinePoints = input.habitBaseline === "Mostly consistent" ? 24 : input.habitBaseline === "A little structure" ? 14 : 6;
      const volumePoints = clamp((hours / 10) * 26, 0, 26);
      return clamp(30 + routinePoints + volumePoints);
    }
    case "confidence": {
      const confidenceScore = ratingToPercent(input.confidence);
      const blockerPenalty = clamp((5 - (input.motivationSources || []).length) * 6, 0, 18);
      return clamp(40 + confidenceScore * 0.6 + blockerPenalty);
    }
    case "support": {
      const supportScore =
        (input.familySupport ? 18 : 0) +
        (input.mentorAccess ? 16 : 0) +
        (input.peerSupport ? 12 : 0);
      return clamp(34 + supportScore);
    }
    case "direction": {
      const undecided = input.longTermDirection === "Undecided" ? 20 : 0;
      const interestPoints = clamp((input.interests || []).length * 7, 0, 21);
      return clamp(38 + interestPoints - undecided);
    }
    default:
      return 50;
  }
}

function buildStrengths(answers) {
  const strengths = [];
  const habits = answers?.habits || {};
  const confidence = answers?.confidence || {};
  const support = answers?.support || {};

  if ((Number(habits.weeklyStudyHours) || 0) >= 5) {
    strengths.push({ id: "consistency", label: "Sustained study volume", detail: "You already study weekly, which gives a real base to build on." });
  }
  if (habits.habitBaseline === "Mostly consistent") {
    strengths.push({ id: "routine", label: "Existing routine", detail: "There is an existing rhythm to protect before adding new layers." });
  }
  if ((confidence.motivationSources || []).length > 0) {
    strengths.push({ id: "motivation", label: "Motivation network", detail: "External support fuels follow-through." });
  }
  if (support.mentorAccess || support.peerSupport) {
    strengths.push({ id: "support", label: "Support available", detail: "People around you can hold accountability." });
  }
  if (ratingToPercent(confidence.confidence) >= 60) {
    strengths.push({ id: "belief", label: "Self-belief signal", detail: "Confidence was rated above midpoint." });
  }
  if (strengths.length === 0) {
    strengths.push({ id: "curiosity", label: "Self-awareness", detail: "Honest answers are the first habit of any real system." });
  }
  return strengths;
}

function buildObstacles(answers) {
  const obstacles = [];
  const academic = answers?.academic || {};
  (academic.academicChallenge || []).forEach((id) => {
    obstacles.push({ id, label: `Challenge: ${id}`, detail: "Named as a current challenge." });
  });
  (answers?.confidence?.motivationBlockers || []).forEach((id) => {
    obstacles.push({ id, label: `Blocker: ${id}`, detail: "Named as a motivation blocker." });
  });
  const lowConfidence = ratingToPercent((answers?.confidence || {}).confidence) < 40;
  if (lowConfidence) {
    obstacles.push({ id: "confidence", label: "Confidence gap", detail: "Confidence rated below midpoint; plan should include evidence-building actions." });
  }
  if ((Number((answers?.habits || {}).weeklyStudyHours) || 0) < 3) {
    obstacles.push({ id: "volume", label: "Low study volume", detail: "Below the recommended starter volume." });
  }
  if (obstacles.length === 0) {
    obstacles.push({ id: "momentum", label: "Momentum", detail: "No major obstacles reported; maintain vigilance." });
  }
  return obstacles;
}

function buildPriorities(answers) {
  const scored = [
    { area: "academic", label: PRIORITY_AREA_LABELS.academic, score: areaScore({ area: "academic", value: (answers?.academic || {}).academicChallenge || [], goalClarity: Boolean((answers?.academic || {}).goalTarget) }) },
    { area: "habits", label: PRIORITY_AREA_LABELS.habits, score: areaScore({ area: "habits", habitBaseline: (answers?.habits || {}).habitBaseline, hours: (answers?.habits || {}).weeklyStudyHours }) },
    { area: "confidence", label: PRIORITY_AREA_LABELS.confidence, score: areaScore({ area: "confidence", confidence: (answers?.confidence || {}).confidence, motivationSources: (answers?.confidence || {}).motivationSources }) },
    { area: "support", label: PRIORITY_AREA_LABELS.support, score: areaScore({ area: "support", familySupport: (answers?.support || {}).familySupport, mentorAccess: (answers?.support || {}).mentorAccess, peerSupport: (answers?.support || {}).peerSupport }) },
    { area: "direction", label: PRIORITY_AREA_LABELS.direction, score: areaScore({ area: "direction", interests: (answers?.direction || {}).interests, longTermDirection: (answers?.direction || {}).longTermDirection }) },
  ];
  const priorities = scored
    .map((entry) => ({ area: entry.area, label: entry.label, score: Math.round(entry.score) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const pathByArea = {
    academic: { id: "academic-excellence", title: "Academic Excellence Path", focus: "Goal clarity and exam readiness" },
    habits: { id: "consistency-systems", title: "Consistency Systems Path", focus: "Study habits and routines" },
    confidence: { id: "confidence-evidence", title: "Confidence Through Evidence Path", focus: "Confidence and motivation" },
    support: { id: "support-systems", title: "Support Systems Path", focus: "Environment and accountability" },
    direction: { id: "direction-vision", title: "Direction and Vision Path", focus: "Interests and long-term direction" },
  };

  const primary = priorities[0];
  const recommendedPath = primary ? pathByArea[primary.area] || pathByArea.direction : pathByArea.direction;

  return { priorities, recommendedPath };
}

export function computeBlueprint(answers) {
  const strengths = buildStrengths(answers);
  const obstacles = buildObstacles(answers);
  const { priorities, recommendedPath } = buildPriorities(answers);

  const weightedAverage = BASELINE_ITEMS.reduce((sum, item) => {
    const value = ratingToPercent((answers?.baseline || {})[item.id]);
    return sum + value * item.weight;
  }, 0);
  const baselineScore = Math.round(clamp(weightedAverage));

  const baseline = {
    score: baselineScore,
    items: BASELINE_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      percent: ratingToPercent((answers?.baseline || {})[item.id]),
    })),
    explanation:
      `Your baseline progress score is ${baselineScore}/100, derived from self-reported confidence, consistency, clarity and readiness. ` +
      `It is a starting point for tracking, not a scientific diagnosis or a judgment about you.`,
  };

  return {
    strengths,
    obstacles,
    priorities,
    baseline,
    recommendedPath,
    honestyNote:
      "This blueprint is based on the answers you provided. It is a planning aid, not a clinical or scientific diagnosis, and no score should be treated as fixed.",
  };
}
