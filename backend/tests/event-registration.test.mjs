import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

process.env.DATABASE_URL ||= "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.NODE_ENV = "test";
process.env.CMS_APP_URL ||= "http://localhost:3001";
const { buildApp } = await import("../dist/app.js");
const { prisma } = await import("../dist/shared/database/prisma.js");
const { isNextMoveSessionOpen, nextMoveScheduleLabel } =
  await import("../dist/modules/events/next-move-schedule.js");
test.beforeEach((t) => {
  mockMethod(t, prisma.siteContent, "findUnique", async () => null);
});

test("both published Next Move sessions close at their own Vietnam-time cutoff", () => {
  for (const [id, end] of [
    ["2026-12-18", "2026-12-18T21:00:00+07:00"],
    ["2026-12-20", "2026-12-20T15:00:00+07:00"],
  ]) {
    const cutoff = Date.parse(end);
    assert.equal(isNextMoveSessionOpen(id, cutoff - 1), true, id);
    assert.equal(isNextMoveSessionOpen(id, cutoff), true, id);
    assert.equal(isNextMoveSessionOpen(id, cutoff + 1), false, id);
  }
  assert.equal(
    isNextMoveSessionOpen("2026-12-06", Date.parse("2026-12-01")),
    false,
  );
  assert.equal(
    isNextMoveSessionOpen("2026-12-13", Date.parse("2026-12-01")),
    false,
  );
  const schedule = "18/12: 19:30–21:00 · 20/12: 13:30–15:00";
  assert.equal(
    nextMoveScheduleLabel(),
    `${schedule} · Giờ Việt Nam · Trực tuyến`,
  );
  assert.equal(
    nextMoveScheduleLabel(true),
    `${schedule} · Vietnam time · Online`,
  );
});
function mockMethod(t, delegate, key, replacement) {
  const original = delegate[key];
  delegate[key] = replacement;
  t.after(() => {
    delegate[key] = original;
  });
}
const url = "/api/public/event-registrations";
const admin = "/api/admin/event-registrations";

test("completed December 13 session migrates into CMS, remains editable and stays closed to registration", async (t) => {
  let row;
  mockMethod(t, prisma.siteContent, "findUnique", async () => row ?? null);
  mockMethod(t, prisma.siteContent, "create", async ({ data }) => {
    row = { ...data, updatedAt: new Date() };
    return row;
  });
  mockMethod(t, prisma.siteContent, "updateMany", async ({ data }) => {
    row = { ...row, ...data, updatedAt: new Date(row.updatedAt.getTime() + 1) };
    return { count: 1 };
  });
  mockMethod(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: true },
  }));
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  const app = await buildApp();
  t.after(() => app.close());
  const headers = {
    cookie: `vgg_consultation_session=${"a".repeat(64)}`,
    origin: process.env.CMS_APP_URL,
    "x-vgg-admin": "1",
  };
  const endpoint = `${admin}/configuration`;
  const configuration = (await app.inject({ url: endpoint, headers })).json()
    .data;
  assert.equal(configuration.item.archivedSessions[0].id, "2026-12-13");
  assert.equal(configuration.item.archivedSessions[0].programs.length, 5);
  // Configurations saved before the new field receive the completed session.
  const oldValue = structuredClone(configuration.item);
  delete oldValue.archivedSessions;
  row = { value: oldValue, updatedAt: new Date() };
  const legacy = (await app.inject({ url: endpoint, headers })).json().data;
  assert.equal(legacy.item.archivedSessions[0].id, "2026-12-13");
  const completed = legacy.item.archivedSessions[0];
  completed.title = "Buổi 13 đã sửa trong CMS";
  completed.enTitle = "Edited completed session";
  completed.summary = "Kế toán, Luật Kinh tế";
  completed.enSummary = "Accounting, Economic Law";
  completed.startsAt = "2026-12-13T14:00:00+07:00";
  completed.endsAt = "2026-12-13T16:00:00+07:00";
  completed.programs[0][1] = "Quản trị kinh doanh đã sửa";
  const saved = await app.inject({
    url: endpoint,
    method: "PUT",
    headers,
    payload: legacy,
  });
  assert.equal(saved.statusCode, 200, saved.body);
  const published = (
    await app.inject("/api/public/events/next-move/configuration")
  ).json().data;
  assert.equal(published.item.archivedSessions[0].title, completed.title);
  assert.equal(published.item.archivedSessions[0].enTitle, completed.enTitle);
  assert.equal(published.item.archivedSessions[0].time, "14:00–16:00");
  assert.equal(
    published.item.archivedSessions[0].programs[0][1],
    "Quản trị kinh doanh đã sửa",
  );
  assert.equal(
    (
      await app.inject({
        url,
        method: "POST",
        payload: { ...input(), sessionIds: [completed.id] },
      })
    ).statusCode,
    422,
  );
  const invalid = structuredClone(published);
  invalid.item.archivedSessions[0].endsAt =
    invalid.item.archivedSessions[0].startsAt;
  assert.equal(
    (
      await app.inject({
        url: endpoint,
        method: "PUT",
        headers,
        payload: invalid,
      })
    ).statusCode,
    400,
  );
  const removed = {
    ...published,
    item: { ...published.item, archivedSessions: [] },
  };
  assert.equal(
    (
      await app.inject({
        url: endpoint,
        method: "PUT",
        headers,
        payload: removed,
      })
    ).statusCode,
    200,
  );
  assert.deepEqual(
    (await app.inject("/api/public/events/next-move/configuration")).json().data
      .item.archivedSessions,
    [],
  );
});
const input = () => ({
  requestId: randomUUID(),
  eventId: "the-next-move-2026-12",
  fullName: "  Nguyễn   Văn An  ",
  email: "AN@example.com",
  phone: "+84 988-486-869",
  isVluAlumnus: false,
  programme: "quan-tri-kinh-doanh",
  sessionIds: ["2026-12-20", "2026-12-18", "2026-12-18"],
  applicationStage: "chuan-bi-ho-so",
  question: "Hồ sơ gồm những gì?",
  consent: true,
  consentVersion: "the-next-move-2026-12-v1",
  attribution: { utm_source: "facebook", utm_campaign: "next-move" },
});

test("event registration persists normalized fields and makes retries idempotent", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-11-30T05:00:00Z"));
  let saved;
  let writes = 0;
  mockMethod(
    t,
    prisma.eventRegistration,
    "findUnique",
    async () => saved ?? null,
  );
  mockMethod(
    t,
    prisma.eventRegistration,
    "upsert",
    async ({ create, update }) => {
      assert.deepEqual(update, {});
      writes++;
      saved = { id: randomUUID(), ...create };
      return saved;
    },
  );
  const app = await buildApp();
  t.after(() => app.close());
  const payload = input();
  const result = await app.inject({ method: "POST", url, payload });
  assert.equal(result.statusCode, 201);
  assert.equal(saved.fullName, "Nguyễn Văn An");
  assert.equal(saved.email, "an@example.com");
  assert.equal(saved.phone, "+84988486869");
  assert.equal(saved.isVluAlumnus, false);
  assert.deepEqual(saved.sessionIds, ["2026-12-18", "2026-12-20"]);
  assert.equal(saved.attribution.utm_source, "facebook");
  assert.equal(saved.question, payload.question);
  assert.equal(saved.consentVersion, payload.consentVersion);
  assert.equal("consent" in saved, false);
  assert.equal(
    (await app.inject({ method: "POST", url, payload })).json().data.id,
    saved.id,
  );
  assert.equal(writes, 1);
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: { ...payload, fullName: "Khác" },
      })
    ).statusCode,
    409,
  );
});

test("event registration rejects invalid consent, programmes, sessions, contact data and oversize bodies", async (t) => {
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  const app = await buildApp();
  t.after(() => app.close());
  let writes = 0;
  mockMethod(t, prisma.eventRegistration, "upsert", async () => {
    writes++;
  });
  const invalid = [
    { consent: false },
    { programme: "invalid" },
    { sessionIds: [] },
    { sessionIds: ["2027-01-01"] },
    { sessionIds: ["2026-12-13"] },
    { phone: "abcdef" },
    { isVluAlumnus: "yes" },
    { website: "spam" },
    { consentVersion: "old" },
    { question: "x".repeat(501) },
  ];
  for (const [index, override] of invalid.entries()) {
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url,
          remoteAddress: `198.51.100.${index + 1}`,
          payload: { ...input(), ...override },
        })
      ).statusCode,
      422,
    );
  }
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: { ...input(), question: "x".repeat(17000) },
      })
    ).statusCode,
    413,
  );
  assert.equal(writes, 0);
});

test("event registration closes elapsed sessions and limits repeated submissions", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-19T05:00:00Z"));
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  const app = await buildApp();
  t.after(() => app.close());
  for (let n = 0; n < 5; n++) {
    assert.equal(
      (await app.inject({ method: "POST", url, payload: input() })).json().code,
      "SESSION_CLOSED",
    );
  }
  assert.equal(
    (await app.inject({ method: "POST", url, payload: input() })).statusCode,
    429,
  );
});

test("18 December evening registration stays open after 15:00 and closes at 21:00 Vietnam time", async (t) => {
  let now = Date.parse("2026-12-18T08:01:00Z");
  t.mock.method(Date, "now", () => now);
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  mockMethod(t, prisma.eventRegistration, "upsert", async ({ create }) => ({
    id: randomUUID(),
    ...create,
  }));
  const app = await buildApp();
  t.after(() => app.close());
  for (const time of [
    "2026-12-18T08:01:00Z",
    "2026-12-18T13:59:59Z",
    "2026-12-18T14:00:00Z",
  ]) {
    now = Date.parse(time);
    const response = await app.inject({
      method: "POST",
      url,
      payload: { ...input(), sessionIds: ["2026-12-18"] },
    });
    assert.equal(response.statusCode, 201, time);
  }
  now = Date.parse("2026-12-18T14:00:00.001Z");
  const ended = await app.inject({
    method: "POST",
    url,
    payload: { ...input(), sessionIds: ["2026-12-18"] },
  });
  assert.equal(ended.json().code, "SESSION_CLOSED");
});

test("updated Info Session accepts newly listed programmes on their published dates", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-14T05:00:00Z"));
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  mockMethod(t, prisma.eventRegistration, "upsert", async ({ create }) => ({
    id: randomUUID(),
    ...create,
  }));
  const app = await buildApp();
  t.after(() => app.close());
  for (const [programme, session] of [
    ["khoa-hoc-moi-truong", "2026-12-18"],
    ["truyen-thong-da-phuong-tien", "2026-12-20"],
    ["tam-ly-hoc", "2026-12-20"],
  ]) {
    const result = await app.inject({
      method: "POST",
      url,
      payload: { ...input(), programme, sessionIds: [session] },
    });
    assert.equal(result.statusCode, 201, programme);
  }
});

test("CMS configuration persists edits, protects access, detects conflicts and drives public registration", async (t) => {
  let row = null;
  let manager = true;
  let saved;
  mockMethod(t, prisma.siteContent, "findUnique", async () => row);
  mockMethod(t, prisma.siteContent, "create", async ({ data }) => {
    row = { ...data, updatedAt: new Date("2026-12-14T10:00:00Z") };
    return row;
  });
  mockMethod(t, prisma.siteContent, "updateMany", async ({ where, data }) => {
    if (!row || row.updatedAt.getTime() !== where.updatedAt.getTime())
      return { count: 0 };
    row = { ...row, ...data, updatedAt: new Date(row.updatedAt.getTime() + 1) };
    return { count: 1 };
  });
  mockMethod(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: manager },
  }));
  mockMethod(t, prisma.eventRegistration, "findUnique", async () => null);
  mockMethod(t, prisma.eventRegistration, "upsert", async ({ create }) => {
    saved = create;
    return { id: randomUUID(), ...create };
  });
  const app = await buildApp();
  t.after(() => app.close());
  const configUrl = `${admin}/configuration`;
  const publicConfig = "/api/public/events/next-move/configuration";
  const headers = {
    cookie: `vgg_consultation_session=${"a".repeat(64)}`,
    origin: process.env.CMS_APP_URL,
    "x-vgg-admin": "1",
  };
  assert.equal((await app.inject(configUrl)).statusCode, 401);
  const data = (await app.inject({ url: configUrl, headers })).json().data;
  const item = structuredClone(data.item);
  item.name = "Info Session đã sửa";
  item.closesAt = "2099-12-31T15:00:00+07:00";
  item.sessions[0].startsAt = "2099-12-22T18:00:00+07:00";
  item.sessions[0].endsAt = "2099-12-22T20:30:00+07:00";
  item.sessions[0].programs.push(["nganh-moi", "Ngành mới trong CMS"]);
  const payload = { ...data, item };
  manager = false;
  assert.equal(
    (await app.inject({ method: "PUT", url: configUrl, headers, payload }))
      .statusCode,
    403,
  );
  manager = true;
  assert.equal(
    (
      await app.inject({
        method: "PUT",
        url: configUrl,
        headers: { cookie: headers.cookie },
        payload,
      })
    ).statusCode,
    403,
  );
  assert.equal(
    (await app.inject({ method: "PUT", url: configUrl, headers, payload }))
      .statusCode,
    200,
  );
  const published = (await app.inject(publicConfig)).json().data;
  assert.equal(published.item.name, item.name);
  assert.equal(published.item.sessions[0].day, "22");
  assert.equal(published.item.sessions[0].time, "18:00–20:30");
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: {
          ...input(),
          programme: "nganh-moi",
          sessionIds: [item.sessions[0].id],
        },
      })
    ).statusCode,
    201,
  );
  assert.equal(saved.programme, "nganh-moi");
  assert.equal(
    (
      await app.inject({
        method: "PUT",
        url: configUrl,
        headers,
        payload: {
          ...published,
          item: { ...published.item, label: "Lần lưu tiếp" },
        },
      })
    ).statusCode,
    200,
  );
  assert.equal(
    (
      await app.inject({
        method: "PUT",
        url: configUrl,
        headers,
        payload: published,
      })
    ).statusCode,
    409,
  );
  const invalid = structuredClone(published);
  invalid.item.sessions[0].endsAt = invalid.item.sessions[0].startsAt;
  assert.equal(
    (
      await app.inject({
        method: "PUT",
        url: configUrl,
        headers,
        payload: invalid,
      })
    ).statusCode,
    400,
  );
  const emptyProgrammes = structuredClone(published);
  emptyProgrammes.item.sessions[0].programs = [];
  const emptyResult = await app.inject({
    method: "PUT",
    url: configUrl,
    headers,
    payload: emptyProgrammes,
  });
  assert.equal(emptyResult.statusCode, 400);
  assert.match(emptyResult.json().message, /Buổi 1 .*chưa có ngành/);
  const noSessions = await app.inject({
    method: "PUT",
    url: configUrl,
    headers,
    payload: { ...published, item: { ...published.item, sessions: [] } },
  });
  assert.equal(noSessions.statusCode, 400);
  assert.match(noSessions.json().message, /Thêm ít nhất một buổi tổ chức/);
  let current = (await app.inject({ url: configUrl, headers })).json().data;
  const closed = await app.inject({
    method: "PATCH",
    url: configUrl,
    headers,
    payload: { revision: current.revision, isOpen: false },
  });
  assert.equal(closed.statusCode, 200);
  assert.equal((await app.inject(publicConfig)).statusCode, 200);
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: { ...input(), sessionIds: [item.sessions[0].id] },
      })
    ).json().code,
    "REGISTRATION_CLOSED",
  );
  current = closed.json().data;
  const privateEvent = await app.inject({
    method: "PATCH",
    url: configUrl,
    headers,
    payload: {
      revision: current.revision,
      visibility: "PRIVATE",
      isOpen: true,
    },
  });
  assert.equal(privateEvent.statusCode, 200);
  assert.equal((await app.inject(publicConfig)).statusCode, 404);
  mockMethod(t, prisma.siteContent, "findMany", async ({ where }) => {
    assert.equal(where.key.not, "event.next-move.configuration");
    return [];
  });
  assert.deepEqual(
    (await app.inject("/api/public/site-content?locale=vi")).json().data
      .contents,
    [],
  );
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: { ...input(), sessionIds: [item.sessions[0].id] },
      })
    ).statusCode,
    404,
  );
  assert.equal(
    (await app.inject({ url: configUrl, headers })).json().data.item.visibility,
    "PRIVATE",
  );
});

test("event CMS protects personal data and permits managers to filter and update registrations", async (t) => {
  const id = randomUUID();
  let manager = true;
  const row = {
    ...input(),
    id,
    status: "NEW",
    notes: "",
    payloadHash: "private",
    createdAt: new Date(),
    consentAt: new Date(),
  };
  mockMethod(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: manager },
  }));
  let where, selectedFields;
  mockMethod(t, prisma.eventRegistration, "findMany", async (args) => {
    where = args.where;
    selectedFields = args.select;
    return [row];
  });
  mockMethod(t, prisma.eventRegistration, "count", async () => 1);
  mockMethod(t, prisma.eventRegistration, "findUnique", async ({ where }) =>
    where.id === id ? row : null,
  );
  mockMethod(t, prisma.eventRegistration, "updateMany", async ({ data }) => {
    Object.assign(row, data);
    return { count: 1 };
  });
  const app = await buildApp();
  t.after(() => app.close());
  const headers = { cookie: `vgg_consultation_session=${"a".repeat(64)}` };
  assert.equal((await app.inject({ url: admin })).statusCode, 401);
  assert.equal((await app.inject({ url: `${admin}/${id}` })).statusCode, 401);
  manager = false;
  assert.equal((await app.inject({ url: admin, headers })).statusCode, 403);
  manager = true;
  const list = await app.inject({
    url: `${admin}?session=2026-12-06&programme=quan-tri-kinh-doanh&status=NEW&q=An&page=2`,
    headers,
  });
  assert.equal(list.statusCode, 200);
  assert.deepEqual(where.sessionIds, { has: "2026-12-06" });
  assert.equal(where.programme, "quan-tri-kinh-doanh");
  assert.equal(where.status, "NEW");
  assert.equal(where.OR.length, 3);
  assert.equal(selectedFields.question, undefined);
  const exported = await app.inject({
    url: `${admin}?export=1&limit=100`,
    headers,
  });
  assert.equal(exported.statusCode, 200);
  for (const key of [
    "isVluAlumnus",
    "applicationStage",
    "question",
    "notes",
    "consentVersion",
    "consentAt",
    "attribution",
  ])
    assert.equal(selectedFields[key], true);
  assert.equal(selectedFields.payloadHash, undefined);
  assert.equal(selectedFields.requestId, undefined);
  const detail = (await app.inject({ url: `${admin}/${id}`, headers })).json()
    .data.item;
  assert.equal(detail.payloadHash, undefined);
  assert.equal(detail.requestId, undefined);
  const payload = { status: "RECEIVED", notes: "Đã gọi xác nhận tham dự." };
  assert.equal(
    (
      await app.inject({
        method: "PATCH",
        url: `${admin}/${id}`,
        payload,
        headers,
      })
    ).statusCode,
    403,
  );
  const mutation = {
    ...headers,
    origin: process.env.CMS_APP_URL,
    "x-vgg-admin": "1",
  };
  assert.equal(
    (
      await app.inject({
        method: "PATCH",
        url: `${admin}/${id}`,
        payload,
        headers: mutation,
      })
    ).statusCode,
    200,
  );
  assert.equal(row.status, "RECEIVED");
  assert.equal(row.notes, payload.notes);
  assert.equal(
    (await app.inject({ url: `${admin}/${randomUUID()}`, headers })).statusCode,
    404,
  );
});
