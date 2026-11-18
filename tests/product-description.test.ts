import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeProductDescription } from "../lib/product-description.ts";

test("sanitizeProductDescription preserves supported formatting", () => {
  assert.equal(
    sanitizeProductDescription("<p>New <strong>bold</strong> and <em>italic</em></p><ul><li>First</li></ul>"),
    "<p>New <strong>bold</strong> and <em>italic</em></p><ul><li>First</li></ul>",
  );
});

test("sanitizeProductDescription strips unsafe markup and attributes", () => {
  assert.equal(
    sanitizeProductDescription('<p onclick="alert(1)">Safe</p><img src="x" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Link</a>'),
    "<p>Safe</p>Link",
  );
});

test("sanitizeProductDescription leaves legacy plain text unchanged", () => {
  assert.equal(sanitizeProductDescription("A description\non two lines"), "A description\non two lines");
});
