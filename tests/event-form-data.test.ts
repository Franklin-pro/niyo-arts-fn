import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEventFormData } from "../services/event-form-data.ts";

const photo = (name: string) => new File(["x"], name, { type: "image/jpeg" });

test("sends every gallery photo under the images field", () => {
  const body = buildEventFormData(
    { title: "Art Day", date: "2026-12-05 18:00", location: "Kigali", description: "Music", imageUrl: "" },
    [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")],
  );

  const files = body.getAll("images") as File[];
  assert.equal(files.length, 3);
  assert.deepEqual(files.map((file) => file.name), ["a.jpg", "b.jpg", "c.jpg"]);
  assert.equal(body.get("title"), "Art Day");
  assert.equal(body.get("date"), "2026-12-05 18:00");
});

test("skips undefined fields and leaves no images when there are no photos", () => {
  const body = buildEventFormData({ title: "Art Day", imageUrl: undefined }, []);

  assert.equal(body.get("title"), "Art Day");
  assert.equal(body.has("imageUrl"), false);
  assert.equal(body.has("images"), false);
});
