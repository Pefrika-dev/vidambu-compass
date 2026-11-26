/**
 * Vidambu Compass — pure planning logic.
 * Turns a Student Blueprint + curriculum into the 12-week Ascension Path,
 * computes the Daily Three, applies mentor feedback and derives next steps.
 */

export const DEFAULT_REFLECTIONS = {
  1: "What did you learn about your direction this week?",
  2: "What was the smallest useful action you took?",
  3: "How did your daily rhythm hold up?",
  4: "What focus strategy worked, and what did not?",
  5: "What evidence of progress did you collect?",
  6: "How did your support systems help or miss?",
  7: "What would you adjust next week?",
  8: "How is your consistency compounding?",
  9: "What did deep practice teach you?",
  10: "What did reflection reveal?",
  11: "How did you sustain momentum?",
  12: "What proof do you have, and what is next?",
};

export function defaultReflection(week) {
  return DEFAULT_REFLECTIONS[week] || DEFAULT_REFLECTIONS[12];
}

export function generateProgram(blueprint, curriculum) {
  const weeks = (curriculum || []).map((stage) => ({
    week: stage.week,
    theme: stage.theme,
    actions: (stage.actions || []).map((action, index) => normalizeAction(action, stage.week, index)),
    reflection: stage.reflection || defaultReflection(stage.week),
    resources: stage.resources || [],
    mentorCheckIn: stage.mentorCheckIn !== undefined ? stage.mentorCheckIn : [4, 8, 12].includes(stage.week),
    focusArea: blueprint?.priorities?.[0]?.area || "habits",
  }));
  return {
    weeks,
    durationWeeks: 12,
    priorities: blueprint?.priorities || [],
  };
}

function normalizeAction(action, week, index) {
  if (typeof action === "string") {
    return { id: `w${week}-a${index + 1}`, title: action, source: "plan" };
  }
  return {
    id: action.id || `w${week}-a${index + 1}`,
    title: action.title || String(action),
    source: action.source || "plan",
  };
}

export function getWeek(program, week) {
  const found = (program?.weeks || []).find((w) => w.week === week);
  if (!found) return null;
  return { ...found, reflectionPrompt: found.reflection };
}

export function dailyThree(weekActions, completedActionIds) {
  const completed = new Set(completedActionIds || []);
  const pending = (weekActions || []).filter((action) => !completed.has(action.id));
  return pending.slice(0, 3).map((action) => ({ ...action, completed: false }));
}

/** Actions left behind in weeks before the current one. A missed day is data, not a verdict. */
export function missedActionCount(program, completions = {}, currentWeek) {
  const completed = new Set(Object.keys(completions));
  return (program?.weeks || [])
    .filter((week) => week.week < currentWeek)
    .reduce(
      (count, week) => count + week.actions.filter((action) => !completed.has(action.id)).length,
      0
    );
}

export function applyMentorFeedback(week, feedback) {
  const adjustments = ["increase", "decrease", "keep"];
  const mode = adjustments.includes(feedback?.adjustment) ? feedback.adjustment : "keep";
  const actions = (week?.actions || []).map((action) => ({ ...action }));
  let note = null;
  if (mode === "increase" && feedback?.depth) {
    const id = `${week?.week || 0}-deep`;
    const existing = actions.find((action) => action.id === id);
    if (existing) {
      existing.title = feedback.depth;
      existing.source = "mentor-feedback";
    } else {
      actions.push({ id, title: feedback.depth, source: "mentor-feedback" });
    }
    note = "Mentor requested deeper work; a depth action was added.";
  }
  if (mode === "decrease") {
    const removed = actions.length > 1 ? actions.pop() : null;
    note = removed
      ? `Mentor requested a lighter load; “${removed.title}” was removed from this cycle.`
      : "Mentor requested a lighter load; no further action could be removed.";
  }
  if (feedback?.comment && !note) {
    note = feedback.comment;
  }
  return { actions, mode, note };
}

const OVERWHELM_PATTERN = /(overwhelm|too much|burnout|burnt out|stressed|struggling|could not cope|couldn't cope|lost the rhythm)/i;

export function computeNextStep({ currentWeek, missedCount, feedback, priorities, reflection, difficulty }) {
  if (feedback?.adjustment === "increase") {
    const depthAction = (feedback?.depth || "").trim();
    return {
      action: depthAction || "Take one deeper action aligned with the mentor’s guidance.",
      reason: "Mentor feedback requested increased depth. Next step follows the mentor.",
      source: "mentor-feedback",
    };
  }
  if (feedback?.adjustment === "decrease") {
    return {
      action: "Lighten the next cycle: keep one essential action and drop the rest.",
      reason: "Mentor feedback requested a lower load. Recovery protects consistency.",
      source: "mentor-feedback",
    };
  }
  if (missedCount > 0) {
    return {
      action: `Catch-up check: complete one missed action from week ${currentWeek} before starting new work.`,
      reason: `${missedCount} action(s) were left behind; protect the rhythm with a small win.`,
      source: "self-monitoring",
    };
  }
  const numericDifficulty = Number(difficulty);
  if (Number.isFinite(numericDifficulty) && numericDifficulty > 0 && numericDifficulty <= 2) {
    return {
      action: "Shrink the next action until it fits the week, then continue from there.",
      reason: "Your reflection marked this cycle as difficult. The plan adjusts instead of pushing harder.",
      source: "self-monitoring",
    };
  }
  if (OVERWHELM_PATTERN.test(String(reflection || ""))) {
    return {
      action: "Reduce today’s scope to the smallest useful action and add a recovery block.",
      reason: "Your reflection signalled overwhelm. The plan responds by lowering friction.",
      source: "self-monitoring",
    };
  }
  if ((priorities || []).length) {
    const primary = priorities[0];
    return {
      action: `Advance on the primary priority: ${primary.label}.`,
      reason: "Plan is on track; continue with the next stage of the Ascension Path.",
      source: "plan",
    };
  }
  return { action: "Resume the Daily Three.", reason: "No signals to adjust.", source: "plan" };
}
