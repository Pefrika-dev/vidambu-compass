/**
 * Vidambu Compass — Target & Revision Planner logic.
 * Pure functions only: no DOM, no storage, no network.
 *
 * Grade bands are illustrative planning aids, never official predictions.
 */

export function bandForGrade(bands, grade) {
  const key = String(grade || "").trim();
  return (bands || []).find((band) => String(band.grade) === key) || null;
}

export function targetGap(bands, currentGrade, targetGrade) {
  const current = bandForGrade(bands, currentGrade);
  const target = bandForGrade(bands, targetGrade);
  if (!current || !target) return null;
  return {
    current,
    target,
    pointGap: target.points - current.points,
    midpointGap: ((target.min + target.max) / 2) - ((current.min + current.max) / 2),
  };
}

export function prioritiseSubjects(subjects) {
  const valid = (subjects || [])
    .map((subject) => {
      const raw = subject?.score;
      const missing = raw === null || raw === undefined || raw === "";
      return {
        name: String(subject?.name || "").trim(),
        score: missing ? NaN : Number(raw),
      };
    })
    .filter((subject) => subject.name && Number.isFinite(subject.score) && subject.score >= 0 && subject.score <= 100);
  return [...valid].sort((a, b) => a.score - b.score).map((subject, index) => ({ ...subject, priority: index + 1 }));
}

export function weeklyAllocation(subjects, hoursPerWeek = 6) {
  const ordered = prioritiseSubjects(subjects);
  const hours = Math.max(1, Math.min(40, Number(hoursPerWeek) || 6));
  if (!ordered.length) return [];
  const weights = ordered.map((_, index) => ordered.length - index);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  return ordered.map((subject, index) => ({
    ...subject,
    hoursPerWeek: Math.max(1, Math.round((hours * weights[index]) / totalWeight)),
  }));
}

export function buildRevisionPlan({
  currentGrade = "",
  targetGrade = "",
  bands = [],
  subjects = [],
  hoursPerWeek = 6,
  weeks = 8,
  system = "kcse",
} = {}) {
  const gap = targetGap(bands, currentGrade, targetGrade);
  const allocation = weeklyAllocation(subjects, hoursPerWeek);
  const focus = allocation[0];
  const duration = Math.max(1, Math.min(52, Number(weeks) || 8));
  return {
    system,
    currentGrade,
    targetGrade,
    pointGap: gap ? gap.pointGap : null,
    midpointGap: gap ? Math.round(gap.midpointGap) : null,
    allocation,
    weeks: duration,
    caveat: system === "cbe"
      ? "Illustrative CBE levels — confirm against current KICD guidance."
      : "Illustrative KCSE bands — confirm against current KNEC guidance.",
    checkpoints: [
      `Weeks 1–2: protect ${focus ? focus.hoursPerWeek : 3} hours a week for ${focus ? focus.name : "your weakest subject"}.`,
      "Every week: retrieve before re-reading, then complete one timed question per priority subject.",
      `Week ${Math.max(3, Math.round(duration / 2))}: re-score your current level and adjust the target with a mentor.`,
      "Every week: log one piece of evidence in your Growth Story.",
    ],
  };
}

export function formatPlanText(plan, { name = "", targetLabel = "" } = {}) {
  const lines = [
    "VIDAMBU COMPASS — TARGET & REVISION PLAN",
    name ? `Student: ${name}` : "",
    `Target: ${targetLabel || plan.targetGrade || "—"}`,
    `Weeks: ${plan.weeks}`,
    plan.pointGap !== null ? `Illustrative points gap: ${plan.pointGap}` : "",
    "",
    "Weekly hours by priority:",
    ...plan.allocation.map((item) => `${item.priority}. ${item.name} — ${item.hoursPerWeek} hours/week (current ${item.score})`),
    "",
    "Checkpoints:",
    ...plan.checkpoints.map((item) => `- ${item}`),
    "",
    plan.caveat,
    "This is a planning aid, not a prediction or a guarantee of grades.",
  ];
  return lines.filter((line) => line !== "").join("\n");
}
