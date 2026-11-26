/**
 * Vidambu Compass — content store.
 * Loads the approved content bundle (biography, curriculum, resources, circles,
 * events, AI knowledge sources, mentors, cohorts) from content/compass-content.json.
 *
 * Administrator edits are stored as a local override layer so content can be
 * changed without touching code. In production this layer is replaced by the
 * Supabase tables behind the admin API.
 */

import { KEYS } from "./store.js";

const CONTENT_URL = "./content/compass-content.json";
const OVERRIDES_KEY = KEYS.contentOverrides;

let cache = null;

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load content from ${path}`);
  }
  return response.json();
}

function readOverrides() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(OVERRIDES_KEY) || "{}");
  } catch {
    return {};
  }
}

function applyOverrides(base) {
  const overrides = readOverrides();
  const merged = { ...base };
  ["resources", "cohorts", "events", "mentors", "aiSources", "circles", "products"].forEach((key) => {
    if (Array.isArray(overrides[key])) {
      merged[key] = overrides[key];
    }
  });
  ["sam", "impact", "videos", "booking", "study"].forEach((key) => {
    if (overrides[key] && typeof overrides[key] === "object" && !Array.isArray(overrides[key])) {
      merged[key] = { ...base[key], ...overrides[key] };
    }
  });
  return merged;
}

export async function getContent() {
  if (cache) return cache;
  cache = applyOverrides(await loadJson(CONTENT_URL));
  return cache;
}

export function resetContentCache() {
  cache = null;
}

export function saveContentOverrides(partial) {
  if (typeof window === "undefined") return;
  const current = readOverrides();
  const next = { ...current, ...partial };
  window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next));
  resetContentCache();
}

export function clearContentOverrides() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(OVERRIDES_KEY);
  resetContentCache();
}

export function hasContentOverrides() {
  if (typeof window === "undefined") return false;
  return Boolean(window.localStorage.getItem(OVERRIDES_KEY));
}

export async function getAssessmentContent() {
  const content = await getContent();
  return content.assessment;
}

export async function getCurriculum() {
  const content = await getContent();
  return content.curriculum || [];
}

export async function getResources() {
  const content = await getContent();
  return content.resources || [];
}

export async function getAiSources() {
  const content = await getContent();
  return content.aiSources || [];
}

export async function getCircles() {
  const content = await getContent();
  return content.circles || [];
}

export async function getEvents() {
  const content = await getContent();
  return content.events || [];
}

export async function getMentors() {
  const content = await getContent();
  return content.mentors || [];
}

export async function getCohorts() {
  const content = await getContent();
  return content.cohorts || [];
}

export async function getMethod() {
  const content = await getContent();
  return content.method || null;
}

export async function getSam() {
  const content = await getContent();
  return content.sam || null;
}

export async function getStudy() {
  const content = await getContent();
  return content.study || null;
}

export async function getGuides() {
  const study = await getStudy();
  return study?.guides || [];
}

export async function getVideos() {
  const content = await getContent();
  return content.videos || { channels: {}, categories: [], items: [] };
}

export async function getImpact() {
  const content = await getContent();
  return content.impact || null;
}

export async function getProducts() {
  const content = await getContent();
  return content.products || [];
}

export async function getBooking() {
  const content = await getContent();
  return content.booking || null;
}
