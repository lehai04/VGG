import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const compiled = ts.transpileModule(
  readFileSync(
    new URL("../src/app/api/events/[id]/registrations/route.ts", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  },
).outputText;
function load(fetch) {
  const exports = {};
  new Function("exports", "require", "fetch", compiled)(exports, require, fetch);
  return (request) =>
    exports.POST(request, {
      params: Promise.resolve({ id: "12345678-1234-4234-8234-123456789abc" }),
    });
}
function request({
  origin = "https://website.example",
  body = "{}",
  type = "application/json",
} = {}) {
  return new NextRequest("http://internal-frontend:3000/api/event-registrations", {
    method: "POST",
    headers: { origin, "content-type": type },
    body,
  });
}
function setup(t) {
  const old = { backend: process.env.BACKEND_INTERNAL_URL, origin: process.env.PUBLIC_APP_URL };
  process.env.BACKEND_INTERNAL_URL = "http://internal-backend:4000";
  process.env.PUBLIC_APP_URL = "https://website.example";
  t.after(() => {
    for (const [key, value] of [
      ["BACKEND_INTERNAL_URL", old.backend],
      ["PUBLIC_APP_URL", old.origin],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}
test("managed event proxy uses the configured public origin behind the reverse proxy and retains receipts", async (t) => {
  setup(t);
  let forwarded;
  const POST = load(async (url, options) => {
    forwarded = { url, options };
    return Response.json({ success: true, data: { id: "receipt" } }, { status: 201 });
  });
  const response = await POST(request({ body: '{"fullName":"Test"}' }));
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.id, "receipt");
  assert.equal(
    forwarded.url,
    "http://internal-backend:4000/api/public/events/12345678-1234-4234-8234-123456789abc/registrations",
  );
  assert.equal(forwarded.options.body.toString(), '{"fullName":"Test"}');
  assert.equal(response.headers.get("cache-control"), "no-store");
});
test("managed event proxy blocks foreign origins, wrong types and bodies over the streaming size limit", async (t) => {
  setup(t);
  let forwarded = false;
  const POST = load(async () => {
    forwarded = true;
  });
  assert.equal((await POST(request({ origin: "https://foreign.example" }))).status, 403);
  assert.equal((await POST(request({ type: "text/plain" }))).status, 415);
  assert.equal((await POST(request({ body: "x".repeat(200001) }))).status, 413);
  assert.equal(forwarded, false);
});
test("managed event proxy preserves rate limits and keeps unavailable systems from reporting success", async (t) => {
  setup(t);
  const POST = load(async () =>
    Response.json(
      { success: false, message: "Chờ ít phút" },
      { status: 429, headers: { "retry-after": "60" } },
    ),
  );
  const response = await POST(request());
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  const unavailable = await load(async () => {
    throw new Error("offline");
  })(request());
  assert.equal(unavailable.status, 502);
  assert.notEqual((await unavailable.json()).success, true);
});
