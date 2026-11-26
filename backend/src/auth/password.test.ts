import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "./password.js";

test("password hashes are salted and verify only the matching password", async () => {
  const firstHash = await hashPassword("Correct-Horse-Battery-1");
  const secondHash = await hashPassword("Correct-Horse-Battery-1");

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("Correct-Horse-Battery-1", firstHash), true);
  assert.equal(await verifyPassword("Different-Password-1", firstHash), false);
});

test("password hashing rejects weak passwords", async () => {
  await assert.rejects(() => hashPassword("short"), /entre 12 y 200/i);
});
