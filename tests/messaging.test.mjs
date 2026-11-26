import test from "node:test";
import assert from "node:assert/strict";
import { buildBookingMessage, buildOrderMessage, whatsappUrl } from "../js/compass/messaging.js";

const categories = [
  { id: "school-talk", name: "School Talk" },
  { id: "home-visit", name: "Home Visit" },
];

test("booking message resolves the category name and all key fields", () => {
  const message = buildBookingMessage({
    category: "school-talk", county: "Kiambu", dates: "12–14 December",
    name: "Jane Wanjiku", organisation: "St Claires", phone: "0712345678",
  }, categories);
  assert.match(message, /School Talk/);
  assert.match(message, /Kiambu/);
  assert.match(message, /0712345678/);
  assert.match(message, /not a confirmed booking/);
});

test("booking message never implies payment was taken", () => {
  const message = buildBookingMessage({ category: "home-visit" }, categories);
  assert.match(message, /Not specified/);
  assert.match(message, /not a confirmed booking or payment/);
});

test("order message lists items and asks for confirmation", () => {
  const message = buildOrderMessage({
    items: [
      { title: "Revision guide", quantity: 2, price: "KSh 500" },
      { title: "Empty", quantity: 0 },
    ],
    name: "Amani", phone: "0700000000",
  });
  assert.match(message, /Revision guide × 2/);
  assert.match(message, /KSh 500/);
  assert.doesNotMatch(message, /Empty/);
  assert.match(message, /No payment has been made yet/);
});

test("order message is empty when nothing is selected", () => {
  assert.equal(buildOrderMessage({ items: [] }), "");
});

test("WhatsApp URL strips formatting and encodes the message", () => {
  const url = whatsappUrl("0743 480 435", "Hello Sam\nPlease help");
  assert.ok(url.startsWith("https://wa.me/0743480435?text="));
  assert.match(url, /Hello%20Sam%0APlease%20help/);
  assert.equal(whatsappUrl("", "Hello"), null);
});
