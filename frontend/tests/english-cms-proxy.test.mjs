import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const compiled = ts.transpileModule(
  readFileSync(new URL("../../cms/src/app/api/admin/[...path]/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
function load(fetch) {
  const exports = {};
  new Function("exports", "require", "fetch", compiled)(
    exports,
    (path) => (path === "@/lib/cms-path" ? { cmsCookie: (value) => value } : require(path)),
    fetch,
  );
  return exports;
}
function setup(t) {
  const old = {
    BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL,
    CMS_APP_URL: process.env.CMS_APP_URL,
  };
  process.env.BACKEND_INTERNAL_URL = "http://internal-backend:4000";
  process.env.CMS_APP_URL = "https://cms.example";
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("CMS English file proxy preserves image/PDF binary bytes, metadata and authentication", async (t) => {
  setup(t);
  const bytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 255, 128, 195, 0]);
  let forwarded;
  const { GET } = load(async (url, options) => {
    forwarded = { url, options };
    return new Response(bytes, {
      headers: {
        "content-type": "image/png",
        "content-disposition": "inline; filename=preview.png",
        "x-image-width": "120",
        "x-image-height": "160",
      },
    });
  });
  const response = await GET(
    new NextRequest("https://cms.example/api/admin/english-registrations/file/abc?preview=1", {
      headers: { cookie: "vgg_consultation_session=test" },
    }),
    { params: Promise.resolve({ path: ["english-registrations", "file", "abc"] }) },
  );
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.equal(response.headers.get("x-image-width"), "120");
  assert.equal(response.headers.get("x-image-height"), "160");
  assert.match(response.headers.get("cache-control"), /no-store, private/);
  assert.equal(
    forwarded.url,
    "http://internal-backend:4000/api/admin/english-registrations/file/abc?preview=1",
  );
  assert.equal(forwarded.options.headers.cookie, "vgg_consultation_session=test");
  const pdf = Uint8Array.from([37, 80, 68, 70, 45, 0, 255, 128]);
  const pdfResponse = await load(
    async () => new Response(pdf, { headers: { "content-type": "application/pdf" } }),
  ).GET(new NextRequest("https://cms.example/api/admin/english-registrations/file/pdf"), {
    params: Promise.resolve({ path: ["english-registrations", "file", "pdf"] }),
  });
  assert.deepEqual(new Uint8Array(await pdfResponse.arrayBuffer()), pdf);
  const denied = await load(async () =>
    Response.json({ message: "Đăng nhập" }, { status: 401 }),
  ).GET(new NextRequest("https://cms.example/api/admin/english-registrations/file/abc"), {
    params: Promise.resolve({ path: ["english-registrations", "file", "abc"] }),
  });
  assert.equal(denied.status, 401);
});

test("CMS English export proxy allows the authenticated export path and enforces origin checks", async (t) => {
  setup(t);
  let calls = 0;
  const { POST } = load(async (url, options) => {
    calls++;
    assert.equal(url, "http://internal-backend:4000/api/admin/english-registrations/export");
    assert.equal(options.headers.cookie, "session=test");
    return Response.json({ success: true, data: { items: [] } });
  });
  const context = { params: Promise.resolve({ path: ["english-registrations", "export"] }) };
  const request = (origin) =>
    new NextRequest("https://cms.example/api/admin/english-registrations/export", {
      method: "POST",
      headers: {
        origin,
        cookie: "session=test",
        "x-vgg-admin": "1",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ids: ["id"] }),
    });
  assert.equal((await POST(request("https://cms.example"), context)).status, 200);
  assert.equal((await POST(request("https://other.example"), context)).status, 403);
  assert.equal(calls, 1);
});
