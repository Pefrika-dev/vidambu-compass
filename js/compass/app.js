/**
 * Vidambu Compass — shared application helpers.
 * Header/footer chrome, session handling, page guards, progress maths,
 * data actions and small utilities used by every page.
 */

import { store, KEYS } from "./store.js";
import { getContent } from "./content.js";
import { computeBlueprint } from "./scoring.js";
import { generateProgram, applyMentorFeedback, missedActionCount } from "./plan.js";

export const ROLE_HOME = {
  student: "dashboard.html",
  parent: "parent.html",
  mentor: "mentor.html",
  admin: "admin.html",
};

export const STEP_SOURCE_LABEL = {
  "mentor-feedback": "Mentor guidance",
  "self-monitoring": "Your check-in",
  plan: "Your plan",
};

export function stepSourceLabel(source) {
  return STEP_SOURCE_LABEL[source] || "Your plan";
}

export const ROLE_LABEL = {
  student: "Student",
  parent: "Parent / Guardian",
  mentor: "Mentor",
  admin: "Administrator",
};

/**
 * Primary navigation. Each entry is [label, href] or [group label, [[href, label], ...]].
 * Groups keep the menu short while still making every surface reachable in one tap.
 */
const NAV = {
  student: [
    ["Dashboard", "dashboard.html"],
    ["12-week plan", "program.html"],
    ["Daily Three", "daily.html"],
    ["Study tools", [
      ["study-hub.html", "Study hub (start here)"],
      ["guides.html", "Subject guides"],
      ["planner.html", "Target & revision planner"],
      ["retention.html", "Retention Constitution"],
      ["videos.html", "Sam's video clips"],
      ["cbe.html", "CBE & transition"],
    ]],
    ["My progress", [
      ["story.html", "Growth story"],
      ["circles.html", "Mentorship circles"],
      ["resources.html", "Resource library"],
      ["events.html", "Events & sessions"],
    ]],
    ["Ask AI guide", "ask.html"],
  ],
  parent: [
    ["Parent view", "parent.html"],
    ["Parents & schools", "portal.html"],
    ["CBE guidance", "cbe.html"],
    ["How it works", "method.html"],
    ["Ask AI guide", "ask.html"],
    ["Book a session", "booking.html"],
  ],
  mentor: [
    ["Mentor desk", "mentor.html"],
    ["Parents & schools", "portal.html"],
    ["Resource library", "resources.html"],
    ["Events", "events.html"],
    ["How it works", "method.html"],
  ],
  admin: [
    ["Admin", "admin.html"],
    ["Parents & schools", "portal.html"],
    ["Resource library", "resources.html"],
    ["Events", "events.html"],
    ["How it works", "method.html"],
  ],
  guest: [
    ["About Sam", "about.html"],
    ["How it works", "method.html"],
    ["Study tools", [
      ["study-hub.html", "Study hub (start here)"],
      ["guides.html", "Subject guides"],
      ["planner.html", "Target & revision planner"],
      ["retention.html", "Retention Constitution"],
      ["videos.html", "Sam's video clips"],
      ["cbe.html", "CBE & transition"],
    ]],
    ["Parents & schools", "portal.html"],
    ["Ask AI guide", "ask.html"],
    ["Book a session", "booking.html"],
  ],
};

const COMPASS_MARK = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.2"/>
  <path d="M15.6 8.4l-2.2 5-5 2.2 2.2-5 5-2.2z" fill="currentColor" opacity=".92"/>
</svg>`;

export function uid(prefix = "id") {
  const random = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function initials(name) {
  return String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function fmtDate(iso, { short = false } = {}) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: short ? "short" : "long",
    year: "numeric",
  }).format(date);
}

export function fmtDateTime(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function toast(message, tone = "info") {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("role", "status");
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const item = document.createElement("div");
  item.className = `toast${tone === "danger" ? " toast--danger" : tone === "ok" ? " toast--ok" : ""}`;
  item.textContent = message;
  stack.appendChild(item);
  window.setTimeout(() => item.remove(), 4200);
}

/* ---------------- session ---------------- */

export function getSession() {
  return store.getSession().user;
}

export function signIn({ role, name, email, demo = false }) {
  const user = {
    id: uid("user"),
    role,
    name: name || (demo ? "Preview " + ROLE_LABEL[role] : "Compass " + ROLE_LABEL[role]),
    email: email || `${role}@preview.vidambucompass.local`,
    demo,
    signedInAt: new Date().toISOString(),
  };
  store.saveSession({ user });
  if (role === "student") {
    const existing = store.getStudent().profile;
    store.saveStudent({
      profile: { name: user.name, email: user.email, sample: Boolean(existing?.sample) },
    });
  }
  return user;
}

export function signOut() {
  store.clearSession();
  window.location.href = "index.html";
}

export function requireAuth(roles = null) {
  const user = getSession();
  const current = location.pathname.split("/").pop() || "index.html";
  if (!user) {
    window.location.replace(`auth.html?next=${encodeURIComponent(current)}`);
    return null;
  }
  if (roles && !roles.includes(user.role)) {
    window.location.replace(ROLE_HOME[user.role] || "index.html");
    return null;
  }
  return user;
}

/* ---------------- chrome ---------------- */

export function mountChrome({ active = "" } = {}) {
  const user = getSession();
  const role = user?.role || "guest";
  const links = NAV[role] || NAV.guest;
  const navLink = ([href, label]) =>
    `<a href="${href}"${href === active ? ' aria-current="page"' : ""}>${label}</a>`;
  const navItems = links
    .map(([label, target]) => {
      if (typeof target === "string") return navLink([target, label]);
      const groupActive = target.some(([href]) => href === active);
      return `<details class="nav-group"${groupActive ? ' data-active="true"' : ""}>
        <summary>${label}<span class="nav-caret" aria-hidden="true">▾</span></summary>
        <div class="nav-panel">${target.map(navLink).join("")}</div>
      </details>`;
    })
    .join("");

  const sessionArea = user
    ? `<span class="session-chip"><b>${escapeHtml(user.name)}</b> · ${ROLE_LABEL[user.role] || user.role}</span>
       <a class="btn btn-light btn-sm" href="profile.html">Profile</a>
       <button class="btn btn-light btn-sm" type="button" data-signout>Sign out</button>`
    : `<a class="btn btn-light btn-sm" href="auth.html">Sign in</a>
       <a class="btn btn-primary btn-sm" href="assessment.html">Start assessment</a>`;

  const mobileSessionArea = user
    ? `<div class="nav-auth">
         <span class="session-chip">${escapeHtml(user.name)} · ${ROLE_LABEL[user.role] || user.role}</span>
         <a class="btn btn-light btn-sm" href="profile.html">Profile</a>
         <button class="btn btn-light btn-sm" type="button" data-signout>Sign out</button>
       </div>`
    : `<div class="nav-auth">
         <a class="btn btn-light btn-sm" href="auth.html">Sign in</a>
         <a class="btn btn-primary btn-sm" href="assessment.html">Start assessment</a>
       </div>`;

  const header = `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="index.html" aria-label="Vidambu Compass home">
          <span class="brand-mark">${COMPASS_MARK}</span>
          <span class="brand-text">Vidambu <span>Compass</span>
            <span class="brand-sub">Know · Follow · Prove</span>
          </span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle>Menu</button>
        <nav class="site-nav" id="site-nav" aria-label="Primary">
          ${navItems}
          ${mobileSessionArea}
        </nav>
        <div class="header-actions">${sessionArea}</div>
      </div>
    </header>`;

  const footer = `
    <footer class="site-footer">
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <a class="brand" href="index.html">
              <span class="brand-mark">${COMPASS_MARK}</span>
              <span class="brand-text">Vidambu <span>Compass</span></span>
            </a>
            <p class="small" style="margin-top:.9rem; max-width:36ch; color:rgba(246,240,228,.66)">
              An adaptive mentorship operating system. Know your direction, follow your plan,
              and prove your progress with evidence — not slogans.
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <div class="footer-links">
              <a href="about.html">About Sam</a>
              <a href="method.html">The method</a>
              <a href="assessment.html">Clarity Assessment</a>
              <a href="resources.html">Resource library</a>
              <a href="ask.html">Ask AI guide</a>
              <a href="circles.html">Mentorship circles</a>
              <a href="events.html">Events &amp; sessions</a>
            </div>
          </div>
          <div>
            <h4>Explore</h4>
            <div class="footer-links">
              <a href="study-hub.html">Student Compass</a>
              <a href="guides.html">Subject guides</a>
              <a href="planner.html">Target planner</a>
              <a href="retention.html">Retention Constitution</a>
              <a href="videos.html">Video clips</a>
              <a href="cbe.html">CBE guidance</a>
              <a href="portal.html">Parents &amp; schools portal</a>
              <a href="store.html">Books &amp; materials</a>
              <a href="booking.html">Book a session</a>
            </div>
          </div>
          <div>
            <h4>Trust &amp; privacy</h4>
            <div class="footer-links">
              <a href="profile.html">Your data &amp; consent</a>
              <a href="method.html#safeguarding">Safeguarding</a>
              <a href="method.html#ai">How the AI guide works</a>
              <a href="profile.html#privacy">Privacy controls</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} Vidambu Compass. Built for Sam Vidambu’s mentorship practice.</span>
          <span>Designed and developed by <a class="credit-link" href="https://thomashondochacha.co.ke" target="_blank" rel="noopener noreferrer">Thomas Hondo Chacha</a></span>
          <span>Preview environment — data stays in this browser. Payments are arranged directly with Sam.</span>
        </div>
      </div>
    </footer>`;

  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);

  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.getElementById("site-nav");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
    }
  });
  document.querySelectorAll("[data-signout]").forEach((button) => {
    button.addEventListener("click", signOut);
  });
}

/* ---------------- data ---------------- */

export function getStudentRecord() {
  const assessments = store.getAssessments().items;
  const blueprints = store.getBlueprints().items;
  const programs = store.getPrograms().items;
  return {
    profile: store.getStudent().profile,
    assessment: assessments[assessments.length - 1] || null,
    blueprint: blueprints[blueprints.length - 1] || null,
    program: programs[programs.length - 1] || null,
    completions: store.getActions().completions,
    reflections: store.getReflections().items,
    evidence: store.getEvidence().items,
    feedback: store.getFeedback().items,
    bookings: store.getBookings().items,
    circles: store.getCircles().memberships,
    consents: store.getConsents(),
  };
}

export { missedActionCount };

export function progressStats(program, completions = {}) {
  if (!program) {
    return { total: 0, done: 0, percent: 0, weeksComplete: 0, currentWeek: 0 };
  }
  const actions = program.weeks.flatMap((week) => week.actions);
  const done = actions.filter((action) => completions[action.id]).length;
  const weeksComplete = program.weeks.filter((week) =>
    week.actions.every((action) => completions[action.id])
  ).length;
  const firstIncomplete = program.weeks.find((week) =>
    week.actions.some((action) => !completions[action.id])
  );
  return {
    total: actions.length,
    done,
    percent: actions.length ? Math.round((done / actions.length) * 100) : 0,
    weeksComplete,
    currentWeek: firstIncomplete ? firstIncomplete.week : 12,
  };
}

export async function saveAssessment(answers) {
  const blueprint = computeBlueprint(answers);
  const content = await getContent();
  const program = generateProgram(blueprint, content.curriculum);
  const now = new Date().toISOString();
  const assessment = { id: uid("asm"), answers, createdAt: now };
  const blueprintRecord = {
    id: uid("bp"),
    assessmentId: assessment.id,
    ...blueprint,
    createdAt: now,
  };
  const programRecord = {
    id: uid("plan"),
    blueprintId: blueprintRecord.id,
    weeks: program.weeks,
    durationWeeks: program.durationWeeks,
    priorities: program.priorities,
    createdAt: now,
    startDate: now,
  };
  store.saveAssessments([...store.getAssessments().items, assessment]);
  store.saveBlueprints([...store.getBlueprints().items, blueprintRecord]);
  store.savePrograms([...store.getPrograms().items, programRecord]);
  return { assessment, blueprint: blueprintRecord, program: programRecord };
}

export function setActionCompleted(actionId, week, done) {
  const completions = { ...store.getActions().completions };
  if (done) {
    completions[actionId] = { week, completedAt: new Date().toISOString() };
  } else {
    delete completions[actionId];
  }
  store.saveActions(completions);
  return completions;
}

export function addReflection({ week, text, shareWithMentor = false, difficulty = null }) {
  const parsedDifficulty = Number(difficulty);
  const item = {
    id: uid("ref"),
    week,
    text,
    shareWithMentor,
    difficulty: Number.isFinite(parsedDifficulty) && parsedDifficulty >= 1 && parsedDifficulty <= 5 ? parsedDifficulty : null,
    createdAt: new Date().toISOString(),
  };
  store.saveReflections([...store.getReflections().items, item]);
  return item;
}

export function addEvidence({ week, title, note = "", type = "note", fileName = "", dataUrl = "" }) {
  const item = {
    id: uid("ev"),
    week,
    title,
    note,
    type,
    fileName,
    dataUrl,
    createdAt: new Date().toISOString(),
  };
  store.saveEvidence([...store.getEvidence().items, item]);
  return item;
}

export function addFeedback({
  week,
  rating,
  comment,
  adjustment = "keep",
  depth = "",
  approveMilestone = false,
  mentorName = "Sam Vidambu",
}) {
  const item = {
    id: uid("fb"),
    week,
    rating: Number(rating) || 0,
    comment,
    adjustment,
    depth,
    approveMilestone,
    mentorName,
    createdAt: new Date().toISOString(),
  };
  store.saveFeedback([...store.getFeedback().items, item]);
  return item;
}

/**
 * Applies a mentor's “adjust next cycle” choice to the following week of the
 * stored plan. Mentor judgement changes the plan; it is never reduced to praise.
 */
export function applyFeedbackToProgram(feedback) {
  const programs = store.getPrograms().items;
  if (!programs.length || !feedback || feedback.adjustment === "keep") return null;
  const program = programs[programs.length - 1];
  const targetWeekNumber = Math.min(12, (Number(feedback.week) || 0) + 1);
  const target = (program.weeks || []).find((week) => week.week === targetWeekNumber);
  if (!target) return null;

  const adapted = applyMentorFeedback(target, feedback);
  if (adapted.mode === "keep") return null;
  program.weeks = (program.weeks || []).map((week) =>
    week.week === targetWeekNumber
      ? { ...week, actions: adapted.actions, mentorNote: adapted.note }
      : week
  );
  store.savePrograms(programs);
  return adapted;
}

export function toggleCircle(circleId) {
  const current = store.getCircles().memberships;
  const next = current.includes(circleId)
    ? current.filter((id) => id !== circleId)
    : [...current, circleId];
  store.saveCircles(next);
  return next;
}

export function toggleBooking(eventId) {
  const current = store.getBookings().items;
  const exists = current.some((item) => item.eventId === eventId);
  const next = exists
    ? current.filter((item) => item.eventId !== eventId)
    : [...current, { eventId, bookedAt: new Date().toISOString() }];
  store.saveBookings(next);
  return next;
}

/* ---------------- sample data ---------------- */

export async function seedSampleData() {
  const user = getSession();
  const answers = {
    academic: {
      goalType: "National exam preparation",
      goalTarget: "KCSE 2027",
      academicChallenge: ["Time", "Focus"],
    },
    habits: { habitBaseline: "A little structure", weeklyStudyHours: 6, planningMethod: "To-do list" },
    confidence: {
      confidence: 3,
      motivationSources: ["Family", "Personal goals"],
      motivationBlockers: ["Fear of failure"],
    },
    support: { familySupport: true, mentorAccess: true, peerSupport: false },
    direction: { interests: ["Science", "Mathematics"], longTermDirection: "University" },
    baseline: { clarity: 3, consistency: 2, confidence: 3, readiness: 4 },
  };
  const saved = await saveAssessment(answers);
  const now = Date.now();
  const completions = {};
  saved.program.weeks.slice(0, 2).forEach((week, weekIndex) => {
    week.actions.forEach((action, actionIndex) => {
      if (weekIndex === 0 || actionIndex === 0) {
        completions[action.id] = {
          week: week.week,
          completedAt: new Date(now - (8 - weekIndex) * 86400000).toISOString(),
        };
      }
    });
  });
  store.saveActions(completions);
  store.saveReflections([
    {
      id: uid("ref"),
      week: 1,
      text: "I wrote my KCSE goal on the wall and blocked 6:00–6:40am for revision. The first two mornings felt slow, but the third was easier.",
      shareWithMentor: true,
      createdAt: new Date(now - 7 * 86400000).toISOString(),
    },
  ]);
  store.saveEvidence([
    {
      id: uid("ev"),
      week: 1,
      title: "Timed practice paper",
      note: "Scored 62% on a full Chemistry paper. Target for the next attempt: 70%.",
      type: "note",
      fileName: "",
      dataUrl: "",
      createdAt: new Date(now - 6 * 86400000).toISOString(),
    },
  ]);
  store.saveFeedback([
    {
      id: uid("fb"),
      week: 1,
      rating: 4,
      comment: "Strong start. Protect the morning block and bring me one marked paper next week.",
      adjustment: "keep",
      depth: "",
      approveMilestone: true,
      mentorName: "Sam Vidambu",
      createdAt: new Date(now - 5 * 86400000).toISOString(),
    },
  ]);
  store.saveBookings([{ eventId: "evt-weekly", bookedAt: new Date(now - 3 * 86400000).toISOString() }]);
  store.saveCircles(["circle-consistency"]);
  store.saveConsents({
    parentSummary: true,
    shareReflectionsWithMentor: true,
    aiJournalUse: false,
    publicStory: false,
  });
  store.saveStudent({
    profile: {
      name: user?.name || "Preview Student",
      email: user?.email || "student@preview.vidambucompass.local",
      sample: true,
    },
  });
  return saved;
}

/* ---------------- export / files ---------------- */

export function exportAllData() {
  let contentOverrides = {};
  try {
    contentOverrides = JSON.parse(window.localStorage.getItem(KEYS.contentOverrides) || "{}") || {};
  } catch {
    contentOverrides = {};
  }
  const payload = {
    exportedAt: new Date().toISOString(),
    session: getSession(),
    student: store.getStudent(),
    assessments: store.getAssessments().items,
    blueprints: store.getBlueprints().items,
    programs: store.getPrograms().items,
    actions: store.getActions().completions,
    reflections: store.getReflections().items,
    evidence: store.getEvidence().items,
    feedback: store.getFeedback().items,
    bookings: store.getBookings().items,
    circles: store.getCircles().memberships,
    circleNotes: store.getCircleNotes(),
    consents: store.getConsents(),
    contentOverrides,
  };
  return payload;
}

export function downloadFile(filename, content, mime = "application/json") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function icsForEvent(event) {
  const date = String(event.date || "").replaceAll("-", "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vidambu Compass//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@vidambucompass.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${date}`,
    `SUMMARY:${event.title}`,
    `DESCRIPTION:${String(event.description || "").replaceAll(",", "\\,")}`,
    `LOCATION:${event.mode === "online" ? "Online" : "In person"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function fileToDataUrl(file, maxBytes = 700 * 1024) {
  return new Promise((resolve) => {
    if (!file || file.size > maxBytes) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export function ringSvg(percent, { size = 108, stroke = 9, dark = false } = {}) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  const track = dark ? "rgba(246,240,228,.18)" : "rgba(16,23,34,.12)";
  const fill = dark ? "#e6cd96" : "#80601f";
  const text = dark ? "#f6f0e4" : "#101722";
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${value}% complete">
    <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${fill}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}"
      stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dy=".35em"
      font-family="Instrument Serif, Georgia, serif" font-size="${Math.round(size * 0.26)}" fill="${text}">${value}%</text>
  </svg>`;
}
