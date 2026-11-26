/**
 * Vidambu Compass — WhatsApp handoff message builders.
 * Pure functions only. No message is sent by this module; it only formats
 * text and a wa.me URL for the user to open deliberately.
 */

export function buildBookingMessage(details = {}, categories = []) {
  const categoryId = String(details.category || "");
  const category = (categories || []).find((item) => item.id === categoryId);
  const lines = [
    "Hello Sam Vidambu, I would like to book a session through Vidambu Compass.",
    `Session: ${category?.name || categoryId || "Not specified"}`,
    `County: ${String(details.county || "Not specified")}`,
    `Preferred dates: ${String(details.dates || "Not specified")}`,
    `Name: ${String(details.name || "Not provided")}`,
    `Organisation / school: ${String(details.organisation || "—")}`,
    `Phone / WhatsApp: ${String(details.phone || "Not provided")}`,
    details.note ? `Note: ${String(details.note)}` : "",
    "I understand this message is a request, not a confirmed booking or payment.",
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildOrderMessage(details = {}) {
  const items = (details.items || []).filter((item) => item && item.title && Number(item.quantity) > 0);
  if (!items.length) return "";
  const lines = [
    "Hello Sam Vidambu, I would like to enquire about these study materials:",
    "",
    ...items.map((item, index) => `${index + 1}. ${item.title} × ${item.quantity}${item.price ? ` — ${item.price}` : ""}`),
    "",
    `Name: ${String(details.name || "Not provided")}`,
    `Phone / WhatsApp: ${String(details.phone || "Not provided")}`,
    details.note ? `Note: ${String(details.note)}` : "",
    "Please confirm availability and payment details. No payment has been made yet.",
  ];
  return lines.filter((line) => line !== "").join("\n");
}

export function whatsappUrl(number, message) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits || !message) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
