/**
 * Vidambu Compass — client-side state store (local browser mode).
 * Shape follows the future Supabase-backed model; swap implementations per environment.
 */

export const KEYS = {
  session: "vidambu_compass:session",
  student: "vidambu_compass:student",
  assessments: "vidambu_compass:assessments",
  blueprints: "vidambu_compass:blueprints",
  programs: "vidambu_compass:programs",
  actions: "vidambu_compass:actions",
  reflections: "vidambu_compass:reflections",
  evidence: "vidambu_compass:evidence",
  feedback: "vidambu_compass:feedback",
  bookings: "vidambu_compass:bookings",
  circles: "vidambu_compass:circles",
  circleNotes: "vidambu_compass:circleNotes",
  consents: "vidambu_compass:consents",
  contentOverrides: "vidambu_compass:contentOverrides",
};

function safeParse(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function safeStringify(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}

/** Writes never throw: a full or blocked localStorage must not break the UI. */
function safeWrite(key, value) {
  try {
    const serialized = safeStringify(value);
    if (serialized === null) return false;
    window.localStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

export const store = {
  getSession: () => safeParse(KEYS.session, { user: null }),
  saveSession: (session) => safeWrite(KEYS.session, session),
  clearSession: () => window.localStorage.removeItem(KEYS.session),

  getStudent: () => safeParse(KEYS.student, { profile: null }),
  saveStudent: (student) => safeWrite(KEYS.student, student),

  getAssessments: () => safeParse(KEYS.assessments, { items: [] }),
  saveAssessments: (items) => safeWrite(KEYS.assessments, { items }),

  getBlueprints: () => safeParse(KEYS.blueprints, { items: [] }),
  saveBlueprints: (items) => safeWrite(KEYS.blueprints, { items }),

  getPrograms: () => safeParse(KEYS.programs, { items: [] }),
  savePrograms: (items) => safeWrite(KEYS.programs, { items }),

  getActions: () => safeParse(KEYS.actions, { completions: {} }),
  saveActions: (completions) => safeWrite(KEYS.actions, { completions }),

  getReflections: () => safeParse(KEYS.reflections, { items: [] }),
  saveReflections: (items) => safeWrite(KEYS.reflections, { items }),

  getEvidence: () => safeParse(KEYS.evidence, { items: [] }),
  saveEvidence: (items) => safeWrite(KEYS.evidence, { items }),

  getFeedback: () => safeParse(KEYS.feedback, { items: [] }),
  saveFeedback: (items) => safeWrite(KEYS.feedback, { items }),

  getBookings: () => safeParse(KEYS.bookings, { items: [] }),
  saveBookings: (items) => safeWrite(KEYS.bookings, { items }),

  getCircles: () => safeParse(KEYS.circles, { memberships: [] }),
  saveCircles: (memberships) => safeWrite(KEYS.circles, { memberships }),

  getCircleNotes: () => safeParse(KEYS.circleNotes, { notes: {} }).notes || {},
  saveCircleNotes: (notes) => safeWrite(KEYS.circleNotes, { notes }),

  getConsents: () => safeParse(KEYS.consents, { parentSummary: false, shareReflectionsWithMentor: false, aiJournalUse: false, publicStory: false }),
  saveConsents: (consents) => safeWrite(KEYS.consents, consents),

  clearAll: () => {
    Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
  },
};
