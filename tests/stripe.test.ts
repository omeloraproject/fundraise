import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { stripeReady, usesStripe } from "../src/lib/fundraise/checkout.ts";
import { cartQuery, fits, leftOf, packLines, readCart, totalOf, unpackLines } from "../src/lib/fundraise/order.ts";
import { emailHtml, emailText } from "../src/lib/magic-link-email.ts";
import { orderEmail, stillTimeToEmail, wontEverSend } from "../src/lib/fundraise/order-email.ts";
import { signedByStripe, toForm } from "../src/lib/stripe-signature.ts";

const items = [{ id: "a", quantity: 10, sold: 4 }, { id: "b", quantity: null, sold: 99 }];
test("a link can only ask for real items and sensible amounts", () => {
  const cart = (q: string) => readCart(new URLSearchParams(q), items);
  assert.deepEqual(cart("i=1.2&i=2.1"), [{ itemId: "a", quantity: 2 }, { itemId: "b", quantity: 1 }]);
  assert.deepEqual(cart("i=3.2&i=0.2&i=a.2&i=1.0&i=1.-1&i=2.1e9&i=1"), []);
  assert.equal(cart("i=1.99")[0].quantity, 20);
  assert.deepEqual(cart(cartQuery(items, { b: 3, a: 0 })), [{ itemId: "b", quantity: 3 }]);
});
test("items someone is paying for aren't sold twice", () => {
  const held = [{ itemId: "a", quantity: 5 }];
  assert.equal(leftOf(items[0], held), 1); assert.equal(leftOf(items[1], held), null);
  assert.equal(fits([{ itemId: "a", quantity: 1 }], items, held), true); assert.equal(fits([{ itemId: "a", quantity: 2 }], items, held), false);
  assert.equal(fits([{ itemId: "b", quantity: 20 }], items, held), true); assert.equal(fits([{ itemId: "gone", quantity: 1 }], items, []), false);
});
test("the order survives the trip through Stripe, and fits its limit", () => {
  const lines = [{ itemId: "cm5abcdefghijklmnopqrstuv", quantity: 20, cents: 100000 }, { itemId: "b", quantity: 1, cents: 150 }];
  assert.deepEqual(unpackLines(packLines(lines)), lines); assert.equal(totalOf(lines), 2000150); assert.deepEqual(unpackLines(undefined), []);
  assert.ok(packLines(Array.from({ length: 12 }, () => lines[0])).length <= 500);
});
test("only messages signed by Stripe count", () => {
  const body = '{"id":"evt_1"}', now = 1_800_000_000_000, t = String(now / 1000), sign = (secret: string) => createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  assert.equal(signedByStripe(body, `t=${t},v1=${sign("good")}`, "good", now), true);
  assert.equal(signedByStripe(body, `t=${t},v1=${sign("old")},v1=${sign("good")}`, "good", now), true);
  assert.equal(signedByStripe(body, `t=${t},v1=${sign("bad")}`, "good", now), false);
  assert.equal(signedByStripe(body + " ", `t=${t},v1=${sign("good")}`, "good", now), false);
  assert.equal(signedByStripe(body, `t=${t},v1=${sign("good")}`, "good", now + 301_000), false);
  for (const h of [null, "", "v1=", "t=abc,v1=00"]) assert.equal(signedByStripe(body, h, "good", now), false);
  assert.equal(signedByStripe(body, `t=${t},v1=${sign("")}`, undefined, now), false);
});
test("nested values are written the way Stripe reads them", () => assert.equal(decodeURIComponent(toForm({ a: [{ b: 1 }], c: undefined, d: { e: "x" } }).toString()), "a[0][b]=1&d[e]=x"));
test("a test key can't run on the live site", () => {
  const key = process.env.STRIPE_SECRET_KEY, env = process.env.VERCEL_ENV;
  process.env.STRIPE_SECRET_KEY = "sk_test_x"; process.env.VERCEL_ENV = "production"; assert.equal(stripeReady(), false);
  process.env.VERCEL_ENV = "preview"; assert.equal(usesStripe("product"), true); assert.equal(usesStripe("donation"), false);
  process.env.STRIPE_SECRET_KEY = "sk_live_x"; process.env.VERCEL_ENV = "production"; assert.equal(stripeReady(), true);
  delete process.env.STRIPE_SECRET_KEY; assert.equal(stripeReady(), false);
  if (key) process.env.STRIPE_SECRET_KEY = key; if (env) process.env.VERCEL_ENV = env; else delete process.env.VERCEL_ENV;
});
test("the order email lists what was bought and stays safe with odd names", () => {
  const base = { name: "Dana <b>Cruz</b>", club: "Key Club", title: "Cookie\r\nbox", kind: "product", totalCents: 550, url: "https://x.test/thanks?order=cs_1", lines: [{ name: "Cookie box", quantity: 3, cents: 100 }, { name: "Wrap & card", quantity: 1, cents: 250 }], facts: [{ label: "Pickup day", value: "Friday" }] };
  const email = orderEmail(base), html = emailHtml(email), text = emailText(email);
  assert.equal(email.title, "Your order: Cookie box"); assert.match(text, /3 × Cookie box: \$3\.00\n1 × Wrap & card: \$2\.50\nPaid: \$5\.50\nPickup day: Friday/);
  assert.ok(!html.includes("<b>Cruz") && html.includes("Wrap &amp; card")); assert.match(orderEmail({ ...base, kind: "ticketed" }).body, /at the door/);
});
test("a late or hopeless order email isn't sent again", () => {
  const paid = new Date("2026-12-28T00:00:00Z"); assert.equal(stillTimeToEmail(paid, paid.getTime() + 3_600_000), true); assert.equal(stillTimeToEmail(paid, paid.getTime() + 24 * 3_600_000), false);
  assert.deepEqual([400, 409, 422, 401, 429, 500, null].map(wontEverSend), [true, true, true, false, false, false, false]);
});
