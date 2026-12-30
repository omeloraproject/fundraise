import assert from "node:assert/strict";
import test from "node:test";
import { checkoutUrl, presetAmount } from "../src/lib/fundraise/checkout.ts";

test("a gift link fills in the amount", () => assert.equal(checkoutUrl("donation", "key-club-movie-night-abc123", presetAmount("12.50")), "https://givebutter.com/key-club-movie-night-abc123?amount=12.50"));
test("tickets and orders open the list of items", () => { for (const kind of ["ticketed", "product"]) assert.equal(checkoutUrl(kind, "key-club-movie-night-abc123", "5"), "https://givebutter.com/key-club-movie-night-abc123/donate"); });
test("a bad amount is left out", () => { for (const bad of [null, "", "0", "-5", "5&x=1", "1e9", "abc", "5.555"]) assert.equal(presetAmount(bad), null); });
