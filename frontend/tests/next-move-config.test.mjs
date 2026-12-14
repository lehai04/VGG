import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const configJson = JSON.parse(
  readFileSync(new URL("../../backend/src/modules/events/next-move.json", import.meta.url), "utf8"),
);
function load(path, imports, fetch = globalThis.fetch) {
  const compiled = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  new Function("exports", "require", "fetch", compiled)(exports, imports, fetch);
  return exports;
}
const schedule = load("../../backend/src/modules/events/next-move-schedule.ts", () => configJson);
const promo = load("../src/features/admissions/the-next-move/NextMovePromo.tsx", (name) => {
  if (name.includes("next-move-schedule")) return schedule;
  if (name.includes("LocalizedLink") || name.endsWith(".css")) return {};
  return require(name);
});

test("CMS-authored promo uses current schedule and escapes editable text", () => {
  const event = structuredClone(schedule.defaultNextMove);
  event.name = '<img src=x onerror="alert(1)">';
  event.enLabel = "<script>test</script>";
  event.sessions = [
    {
      ...event.sessions[0],
      startsAt: "2099-02-03T18:00:00+07:00",
      endsAt: "2099-02-03T20:00:00+07:00",
      time: "18:00–20:00",
    },
  ];
  const html = promo.nextMovePromoHtml("en", event);
  assert.match(html, /03\/02: 18:00–20:00/);
  assert.match(html, /&lt;img/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<img|<script>/);
  assert.equal(schedule.nextMoveDatesLabel(false, event), "03/02/2099");
  assert.equal(promo.nextMovePromoHtml("vi", { ...event, isOpen: false }), "");
  assert.equal(promo.nextMovePromoHtml("en", { ...event, visibility: "PRIVATE" }), "");
});

test("configuration fetch reads saved data without caching and surfaces backend failures", async (t) => {
  const old = process.env.BACKEND_INTERNAL_URL;
  process.env.BACKEND_INTERNAL_URL = "http://backend.test";
  t.after(() => {
    if (old === undefined) delete process.env.BACKEND_INTERNAL_URL;
    else process.env.BACKEND_INTERNAL_URL = old;
  });
  const imports = (name) =>
    name === "react" ? { cache: (fn) => fn } : name === "server-only" ? {} : schedule;
  let name = "Đã sửa từ CMS";
  const data = load(
    "../src/features/admissions/the-next-move/data.ts",
    imports,
    async (url, options) => {
      assert.equal(url, "http://backend.test/api/public/events/next-move/configuration");
      assert.equal(options.cache, "no-store");
      return Response.json({ data: { item: { ...schedule.defaultNextMove, name } } });
    },
  );
  assert.equal((await data.getNextMoveConfiguration()).name, name);
  name = "Lần chỉnh sửa tiếp theo";
  assert.equal((await data.getNextMoveConfiguration()).name, name);
  const unavailable = load(
    "../src/features/admissions/the-next-move/data.ts",
    imports,
    async () => new Response(null, { status: 503 }),
  );
  await assert.rejects(unavailable.getNextMoveConfiguration(), /Không thể tải/);
  const hidden = load(
    "../src/features/admissions/the-next-move/data.ts",
    imports,
    async () => new Response(null, { status: 404 }),
  );
  assert.equal((await hidden.getNextMoveConfiguration()).visibility, "PRIVATE");
  const legacy = load("../src/features/admissions/the-next-move/data.ts", imports, async () =>
    Response.json(
      {
        statusCode: 404,
        error: "Not Found",
        message: "Route GET:/api/public/events/next-move/configuration not found",
      },
      { status: 404 },
    ),
  );
  assert.equal((await legacy.getNextMoveConfiguration()).visibility, "PUBLIC");
  const privateEvent = load("../src/features/admissions/the-next-move/data.ts", imports, async () =>
    Response.json(
      {
        success: false,
        code: "NOT_FOUND",
        message: "Không tìm thấy sự kiện.",
      },
      { status: 404 },
    ),
  );
  assert.equal((await privateEvent.getNextMoveConfiguration()).visibility, "PRIVATE");
});
