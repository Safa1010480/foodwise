import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

const ROOT = process.cwd();

const PRIVATE_API_ROUTES = [
  "src/app/api/auth/me/route.js",
  "src/app/api/profile/route.js",
  "src/app/api/inventory/route.js",
  "src/app/api/inventory/[id]/route.js",
  "src/app/api/alerts/route.js",
  "src/app/api/scan/route.js",
  "src/app/api/scan/history/route.js",
  "src/app/api/scan/[id]/route.js",
  "src/app/api/recipes/route.js",
  "src/app/api/recipes/explain/route.js",
  "src/app/api/recipes/favorites/route.js",
  "src/app/api/shopping/route.js",
  "src/app/api/shopping/[id]/route.js",
  "src/app/api/shopping/move-to-inventory/route.js",
  "src/app/api/waste/route.js",
];

const USER_SCOPED_DATA_ROUTES = [
  "src/app/api/inventory/route.js",
  "src/app/api/inventory/[id]/route.js",
  "src/app/api/alerts/route.js",
  "src/app/api/scan/route.js",
  "src/app/api/scan/history/route.js",
  "src/app/api/scan/[id]/route.js",
  "src/app/api/recipes/route.js",
  "src/app/api/recipes/explain/route.js",
  "src/app/api/recipes/favorites/route.js",
  "src/app/api/shopping/route.js",
  "src/app/api/shopping/[id]/route.js",
  "src/app/api/shopping/move-to-inventory/route.js",
  "src/app/api/waste/route.js",
];

test("bcrypt hashes passwords and rejects wrong passwords", async () => {
  const hash = await bcrypt.hash("HostelPass123", 10);
  assert.notEqual(hash, "HostelPass123");
  assert.equal(await bcrypt.compare("HostelPass123", hash), true);
  assert.equal(await bcrypt.compare("WrongPass123", hash), false);
});

test("JWT verification succeeds for valid token and fails for tampered token", async () => {
  const secret = new TextEncoder().encode(
    "test-secret-key-at-least-32-characters-long"
  );
  const token = await new SignJWT({ email: "student@hostel.edu" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("507f1f77bcf86cd799439011")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);

  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  assert.equal(payload.sub, "507f1f77bcf86cd799439011");

  const wrongSecret = new TextEncoder().encode(
    "different-secret-key-at-least-32-characters"
  );
  await assert.rejects(() =>
    jwtVerify(token, wrongSecret, { algorithms: ["HS256"] })
  );
});

test("every private API route checks getCurrentUser() and returns 401 when unauthenticated", () => {
  for (const relPath of PRIVATE_API_ROUTES) {
    const content = fs.readFileSync(path.join(ROOT, relPath), "utf8");
    assert.match(
      content,
      /getCurrentUser\(\)/,
      `${relPath} must call getCurrentUser() directly`
    );
    assert.match(
      content,
      /status:\s*401/,
      `${relPath} must return 401 when unauthenticated`
    );
  }
});

test("every user-owned data API route filters queries by user.id", () => {
  for (const relPath of USER_SCOPED_DATA_ROUTES) {
    const content = fs.readFileSync(path.join(ROOT, relPath), "utf8");
    assert.match(
      content,
      /userId:\s*user\.id/,
      `${relPath} must filter database queries by userId: user.id`
    );
  }
});

test("src/proxy.js protects all dashboard pages", () => {
  const proxyContent = fs.readFileSync(path.join(ROOT, "src/proxy.js"), "utf8");
  const expectedProtected = [
    "/kitchen",
    "/inventory",
    "/scan",
    "/alerts",
    "/recipes",
    "/shopping",
    "/waste",
    "/profile",
  ];
  for (const route of expectedProtected) {
    assert.ok(
      proxyContent.includes(`"${route}"`),
      `src/proxy.js must protect ${route}`
    );
  }
});
