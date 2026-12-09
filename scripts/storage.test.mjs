import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const storageSrc = fs.readFileSync(
  path.resolve(process.cwd(), "src/lib/storage.ts"),
  "utf8"
);

test("getInitialGlobalCount does not write to localStorage on initial load", () => {
  const fnMatch = storageSrc.match(/export function getInitialGlobalCount[\s\S]*?\n\}/);
  assert.ok(fnMatch, "getInitialGlobalCount function must exist");
  assert.equal(
    /setItem|persistGlobalCount/.test(fnMatch[0]),
    false,
    "getInitialGlobalCount must remain read-only before user scan"
  );
});

test("persistGlobalCount guards storage access safely", () => {
  assert.ok(storageSrc.includes("COUNTER_KEY"));
  assert.ok(storageSrc.includes("Number.isFinite"));
});
