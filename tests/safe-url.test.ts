import { test } from "node:test";
import assert from "node:assert/strict";
import { getSafeReturnTo, safeExternalUrl } from "../lib/safe-url.ts";

test("getSafeReturnTo keeps same-origin paths", () => {
  assert.equal(getSafeReturnTo("?returnTo=%2Fcheckout"), "/checkout");
  assert.equal(getSafeReturnTo("?returnTo=%2Fcart%3Fx%3D1"), "/cart?x=1");
});

test("getSafeReturnTo falls back when returnTo is missing or empty", () => {
  assert.equal(getSafeReturnTo(""), "/account");
  assert.equal(getSafeReturnTo("?returnTo="), "/account");
  assert.equal(getSafeReturnTo("", "/admin"), "/admin");
});

test("getSafeReturnTo rejects open-redirect forms", () => {
  assert.equal(getSafeReturnTo("?returnTo=%2F%2Fevil.com"), "/account");
  assert.equal(getSafeReturnTo("?returnTo=%2F%5Cevil.com"), "/account");
  assert.equal(getSafeReturnTo("?returnTo=https%3A%2F%2Fevil.com"), "/account");
  assert.equal(getSafeReturnTo("?returnTo=javascript%3Aalert(1)"), "/account");
  assert.equal(getSafeReturnTo("?returnTo=%2Fa%0D%0Ab"), "/account");
});

test("safeExternalUrl allows only http and https", () => {
  assert.equal(safeExternalUrl("https://checkout.flutterwave.com/pay/abc"), "https://checkout.flutterwave.com/pay/abc");
  assert.equal(safeExternalUrl("http://example.com/menu.pdf"), "http://example.com/menu.pdf");
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(safeExternalUrl("/relative/path"), null);
  assert.equal(safeExternalUrl(""), null);
  assert.equal(safeExternalUrl(undefined), null);
  assert.equal(safeExternalUrl(42), null);
});
