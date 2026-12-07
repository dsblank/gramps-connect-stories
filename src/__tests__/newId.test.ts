// On a page served over plain http from anything but localhost, browsers
// don't provide crypto.randomUUID. These tests run without it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { newId } from "../newId.js";

test("newId() makes distinct version 4 UUIDs without crypto.randomUUID", () => {
  const saved = crypto.randomUUID;
  // @ts-expect-error -- removing it, as an http page has it
  crypto.randomUUID = undefined;
  try {
    const ids = new Set(Array.from({ length: 200 }, () => newId()));
    assert.equal(ids.size, 200);
    for (const id of ids) {
      assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  } finally {
    crypto.randomUUID = saved;
  }
});

test("no source file calls crypto.randomUUID() directly (use newId())", () => {
  const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        if (name !== "__tests__" && name !== "generated") walk(path);
      } else if (/\.(ts|tsx)$/.test(name) && name !== "newId.ts" && /crypto\.randomUUID\s*\(/.test(readFileSync(path, "utf8"))) {
        offenders.push(path.slice(root.length + 1));
      }
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});
