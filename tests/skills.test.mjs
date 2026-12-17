import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { neighbours } from "../js/skills.js";

test("skills are neighbours when they share a project, and not with themselves", () => {
  const n = neighbours({ a: ["p1", "p2"], b: ["p2"], c: ["p3"], d: ["p1", "p3"] });
  assert.deepEqual(n.a, ["b", "d"]);
  assert.deepEqual(n.b, ["a"]);
  assert.deepEqual(n.c, ["d"]);
  assert.deepEqual(n.d, ["a", "c"]);
});

test("on the page, Python's stack is its projects' skills, and Swift stands alone", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const work = Object.fromEntries([...html.matchAll(/data-skill="([^"]+)" data-work="([^"]+)"/g)].map((m) => [m[1], m[2].split(" ")]));
  const n = neighbours(work);
  assert.deepEqual(new Set(n.python), new Set(["dart", "flutter", "pandas", "sklearn", "typescript", "django", "fastapi", "flask", "numpy", "pytorch", "react", "scipy"]));
  assert.ok(!n.python.includes("javascript") && !n.python.includes("htmlcss"));
  assert.deepEqual(n.swift, []);
  assert.deepEqual(new Set(n.express), new Set(["javascript", "nodejs"]));
});
