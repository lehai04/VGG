import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

process.env.DATABASE_URL ||= "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.NODE_ENV = "test";
process.env.CMS_APP_URL ||= "http://localhost:3001";
const { buildApp } = await import("../dist/app.js");
const { prisma } = await import("../dist/shared/database/prisma.js");
const { managedEventInput, validateAnswers } =
  await import("../dist/modules/events/managed-schema.js");
const definition = () => ({
  title: "Ngày hội sau đại học",
  enTitle: "Postgraduate Open Day",
  description: "Giới thiệu chương trình và giao lưu.",
  enDescription: "Programme presentations and networking.",
  sessions: [
    {
      id: "morning",
      date: "2099-12-06",
      startTime: "09:00",
      endTime: "11:00",
      location: "Cơ sở 3",
      enLocation: "Campus 3",
    },
    {
      id: "afternoon",
      date: "2099-12-07",
      startTime: "14:00",
      endTime: "16:30",
      location: "Hội trường A",
      enLocation: "Hall A",
    },
  ],
  registrationEnabled: true,
  fields: [
    {
      id: "name",
      type: "text",
      label: "Họ tên",
      enLabel: "Full name",
      required: true,
      options: [],
    },
    {
      id: "email",
      type: "email",
      label: "Email",
      enLabel: "Email",
      required: true,
      options: [],
    },
    {
      id: "interest",
      type: "multiple",
      label: "Mối quan tâm",
      enLabel: "Interests",
      required: true,
      options: [
        { id: "mba", label: "Kinh doanh", enLabel: "Business" },
        { id: "it", label: "Công nghệ", enLabel: "Technology" },
      ],
    },
  ],
});
const cookie = { cookie: `vgg_consultation_session=${"a".repeat(64)}` };
const mutation = {
  ...cookie,
  origin: process.env.CMS_APP_URL,
  "x-vgg-admin": "1",
};

test("CMS registration export supports 100-row pages and returns complete answers", async (t) => {
  const eventId = randomUUID();
  const answers = {
    name: "Test",
    programme: ["mba", "it"],
    extra: "Full answer",
  };
  mock(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: true },
  }));
  mock(t, prisma.managedEvent, "findUnique", async () => ({
    ...definition(),
    id: eventId,
  }));
  mock(
    t,
    prisma.managedEventSubmission,
    "findMany",
    async ({ skip, take, where, select }) => {
      assert.equal(skip, 100);
      assert.equal(take, 100);
      assert.equal(where.eventId, eventId);
      assert.equal(select.answers, true);
      return [
        {
          id: randomUUID(),
          answers,
          sessionIds: ["s1"],
          locale: "en",
          createdAt: new Date(),
        },
      ];
    },
  );
  mock(t, prisma.managedEventSubmission, "count", async () => 101);
  const app = await buildApp();
  t.after(() => app.close());
  const response = await app.inject({
    url: `/api/admin/events/${eventId}/registrations?page=2&limit=100`,
    headers: cookie,
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.totalPages, 2);
  assert.deepEqual(response.json().data.items[0].answers, answers);
});
function mock(t, delegate, key, replacement) {
  const old = delegate[key];
  delegate[key] = replacement;
  t.after(() => {
    delegate[key] = old;
  });
}

test("event definitions validate bilingual content, dates, time ranges and form choices", () => {
  const d = definition();
  assert.equal(managedEventInput.parse(d).isOpen, true);
  assert.equal(managedEventInput.parse(d).visibility, "PUBLIC");
  assert.equal(managedEventInput.safeParse(d).success, true);
  for (const invalid of [
    { ...d, enTitle: " " },
    { ...d, enDescription: "" },
    { ...d, sessions: [] },
    { ...d, sessions: [{ ...d.sessions[0], date: "2026-02-30" }] },
    { ...d, sessions: [{ ...d.sessions[0], endTime: "08:59" }] },
    { ...d, sessions: [{ ...d.sessions[0], startTime: "25:00" }] },
    { ...d, sessions: [d.sessions[0], d.sessions[0]] },
    { ...d, fields: [{ ...d.fields[2], options: [d.fields[2].options[0]] }] },
    { ...d, fields: [d.fields[0], d.fields[0]] },
    { ...d, fields: [{ ...d.fields[0], id: "sessionIds" }] },
    { ...d, fields: [] },
  ])
    assert.equal(managedEventInput.safeParse(invalid).success, false);
  assert.equal(
    managedEventInput.safeParse({
      ...d,
      registrationEnabled: false,
      fields: [],
    }).success,
    true,
  );
});

test("section form design preserves typography and support while removing unsafe HTML", () => {
  const source = definition();
  source.description =
    '<p style="color:#d71936;font-weight:300"><strong>Giới thiệu</strong></p><script>alert(1)</script>';
  source.fields = source.fields.map((field, index) => ({
    ...field,
    sectionId: index < 2 ? "contact" : "interest",
    width: index === 1 ? "half" : "full",
    labelHtml: `<em>${field.label}</em>`,
  }));
  source.formDesign = {
    scheduleTitle: "Lịch tư vấn",
    enScheduleTitle: "Counselling schedule",
    theme: "ocean",
    accentColor: "#176a91",
    titleHtml:
      '<u style="color:#176a91">Đăng ký</u><img src=x onerror=alert(1)>',
    sections: [
      { id: "contact", title: "Liên hệ", enTitle: "Contact" },
      {
        id: "interest",
        title: "Mối quan tâm",
        enTitle: "Interests",
        showSessions: true,
      },
    ],
    support: {
      phone: "0988 486 869",
      email: "support@example.com",
      imageUrl: "/api/media/events/support.webp",
      imageAlt: "Hỗ trợ sự kiện",
      enImageAlt: "Event support",
      bodyHtml:
        '<p onclick="alert(1)" style="position:fixed;color:#123456">Liên hệ chúng tôi</p>',
    },
  };
  const parsed = managedEventInput.parse(source);
  assert.equal(parsed.formDesign.scheduleTitle, "Lịch tư vấn");
  assert.equal(parsed.formDesign.enScheduleTitle, "Counselling schedule");
  assert.match(parsed.description, /color:#d71936/);
  assert.match(parsed.description, /font-weight:300/);
  assert.doesNotMatch(parsed.description, /script|alert/);
  assert.match(parsed.formDesign.titleHtml, /<u/);
  assert.doesNotMatch(parsed.formDesign.titleHtml, /img|onerror/);
  assert.doesNotMatch(
    parsed.formDesign.support.bodyHtml,
    /onclick|position|fixed/,
  );
  assert.equal(
    parsed.formDesign.support.imageUrl,
    source.formDesign.support.imageUrl,
  );
  assert.equal(parsed.fields[1].width, "half");
  assert.equal(parsed.formDesign.sections[1].showSessions, true);
  assert.equal(
    managedEventInput.safeParse({
      ...source,
      fields: [{ ...source.fields[0], sectionId: "missing" }],
    }).success,
    false,
  );
  assert.equal(
    managedEventInput.safeParse({
      ...source,
      formDesign: {
        ...source.formDesign,
        support: { imageUrl: "javascript:alert(1)" },
      },
    }).success,
    false,
  );
  assert.equal(
    managedEventInput.safeParse({
      ...source,
      formDesign: {
        ...source.formDesign,
        sections: source.formDesign.sections.map((s) => ({
          ...s,
          showSessions: true,
        })),
      },
    }).success,
    false,
  );
});

test("custom answers reject missing required answers, unknown fields and invalid choices", () => {
  const fields = definition().fields;
  const answers = {
    name: "An",
    email: "an@example.com",
    interest: ["mba", "it"],
  };
  assert.equal(validateAnswers(fields, answers), true);
  assert.equal(
    validateAnswers([{ ...fields[0], type: "rating" }], { name: "5" }),
    true,
  );
  assert.equal(
    validateAnswers([{ ...fields[0], type: "rating" }], { name: "6" }),
    false,
  );
  for (const invalid of [
    { ...answers, name: "" },
    { ...answers, email: "wrong" },
    { ...answers, interest: ["other"] },
    { ...answers, interest: ["mba", "mba"] },
    { ...answers, interest: [] },
    { ...answers, interest: "mba" },
    { ...answers, extra: "injected" },
  ])
    assert.equal(validateAnswers(fields, invalid), false);
  for (const [type, valid, invalid] of [
    ["number", "1.5", "Infinity"],
    ["date", "2026-12-04", "2026-02-30"],
    ["tel", "+84 988 486 869", "abc"],
  ]) {
    const field = [{ ...fields[0], type }];
    assert.equal(validateAnswers(field, { name: valid }), true);
    assert.equal(validateAnswers(field, { name: invalid }), false);
  }
});

test("CMS creation → public event → registration → CMS answers, including safe retries", async (t) => {
  let manager = true;
  let event;
  let receipt;
  let writes = 0;
  mock(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: manager },
  }));
  mock(t, prisma.managedEvent, "create", async ({ data }) => {
    event = { ...data, id: randomUUID(), publishedAt: new Date() };
    return event;
  });
  mock(t, prisma.managedEvent, "findMany", async (args) => {
    assert.equal(args.take > 0, true);
    return event
      ? [{ ...event, _count: { submissions: receipt ? 1 : 0 } }]
      : [];
  });
  mock(t, prisma.managedEvent, "count", async () => (event ? 1 : 0));
  mock(t, prisma.managedEvent, "findUnique", async ({ where }) =>
    event?.id === where.id ? event : null,
  );
  mock(t, prisma.managedEventSubmission, "findUnique", async ({ where }) =>
    receipt?.requestId === where.requestId ? receipt : null,
  );
  mock(t, prisma.managedEventSubmission, "upsert", async ({ create }) => {
    writes++;
    receipt ||= { ...create, id: randomUUID(), createdAt: new Date() };
    return receipt;
  });
  mock(t, prisma.managedEventSubmission, "findMany", async () =>
    receipt ? [receipt] : [],
  );
  mock(t, prisma.managedEventSubmission, "count", async () =>
    receipt ? 1 : 0,
  );
  const app = await buildApp();
  t.after(() => app.close());
  assert.equal((await app.inject("/api/admin/events")).statusCode, 401);
  manager = false;
  assert.equal(
    (await app.inject({ url: "/api/admin/events", headers: cookie }))
      .statusCode,
    403,
  );
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: "/api/admin/events",
        headers: mutation,
        payload: definition(),
      })
    ).statusCode,
    403,
  );
  manager = true;
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: "/api/admin/events",
        headers: cookie,
        payload: definition(),
      })
    ).statusCode,
    403,
  );
  const created = await app.inject({
    method: "POST",
    url: "/api/admin/events",
    headers: mutation,
    payload: definition(),
  });
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().data.item.enTitle, definition().enTitle);
  const publicItem = await app.inject(`/api/public/events/${event.id}`);
  assert.equal(publicItem.statusCode, 200);
  assert.equal(publicItem.json().data.item.sessions[1].enLocation, "Hall A");
  assert.equal((await app.inject("/api/public/events")).json().data.total, 1);
  const payload = {
    requestId: randomUUID(),
    locale: "en",
    sessionIds: ["morning", "afternoon"],
    answers: { name: "An", email: "an@example.com", interest: ["mba"] },
    consent: true,
  };
  const url = `/api/public/events/${event.id}/registrations`;
  const submitted = await app.inject({ method: "POST", url, payload });
  assert.equal(submitted.statusCode, 201);
  assert.equal(receipt.locale, "en");
  assert.deepEqual(receipt.answers, payload.answers);
  assert.equal(
    (await app.inject({ method: "POST", url, payload })).json().data.id,
    receipt.id,
  );
  assert.equal(writes, 1);
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: { ...payload, locale: "vi" },
      })
    ).statusCode,
    409,
  );
  const cms = await app.inject({
    url: `/api/admin/events/${event.id}/registrations`,
    headers: cookie,
  });
  assert.equal(cms.statusCode, 200);
  assert.equal(cms.json().data.total, 1);
  assert.equal(cms.json().data.items[0].answers.email, "an@example.com");
  assert.equal(
    (await app.inject({ url: `/api/admin/events/${event.id}/registrations` }))
      .statusCode,
    401,
  );
});

test("text schedules allow registration without selecting a session", async (t) => {
  const event = {
    ...definition(),
    id: randomUUID(),
    sessions: [],
    formDesign: {
      showSessionSelection: false,
      scheduleHtml:
        '<p style="color:#d71936"><strong>Lịch tư vấn</strong></p><script>alert(1)</script>',
      enScheduleHtml: "<p>Counselling schedule</p>",
    },
  };
  const { id: eventId, ...input } = event;
  const parsed = managedEventInput.parse(input);
  assert.match(parsed.formDesign.scheduleHtml, /color:#d71936/);
  assert.doesNotMatch(parsed.formDesign.scheduleHtml, /script|alert/);
  mock(t, prisma.managedEvent, "findUnique", async () => event);
  mock(t, prisma.managedEventSubmission, "findUnique", async () => null);
  let receipt;
  mock(t, prisma.managedEventSubmission, "upsert", async ({ create }) => {
    receipt = { ...create, id: randomUUID(), createdAt: new Date() };
    return receipt;
  });
  const app = await buildApp();
  t.after(() => app.close());
  const payload = {
    requestId: randomUUID(),
    locale: "vi",
    sessionIds: [],
    answers: { name: "An", email: "an@example.com", interest: ["mba"] },
    consent: true,
  };
  const url = `/api/public/events/${event.id}/registrations`;
  assert.equal(
    (await app.inject({ method: "POST", url, payload })).statusCode,
    201,
  );
  assert.deepEqual(receipt.sessionIds, []);
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url,
        payload: {
          ...payload,
          requestId: randomUUID(),
          sessionIds: ["morning"],
        },
      })
    ).statusCode,
    422,
  );
});

test("event status and privacy are enforced by public APIs and protected CMS updates", async (t) => {
  const event = {
    ...definition(),
    id: randomUUID(),
    isOpen: true,
    visibility: "PUBLIC",
  };
  let manager = true;
  mock(t, prisma.consultationSession, "findUnique", async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: manager },
  }));
  mock(t, prisma.managedEvent, "findUnique", async () => event);
  mock(t, prisma.managedEvent, "updateMany", async ({ data }) => {
    Object.assign(event, data);
    return { count: 1 };
  });
  mock(t, prisma.managedEvent, "findMany", async ({ where }) => {
    assert.deepEqual(where, { visibility: "PUBLIC" });
    return event.visibility === "PUBLIC" ? [event] : [];
  });
  mock(t, prisma.managedEvent, "count", async ({ where }) => {
    assert.deepEqual(where, { visibility: "PUBLIC" });
    return event.visibility === "PUBLIC" ? 1 : 0;
  });
  mock(t, prisma.managedEventSubmission, "findUnique", async () => null);
  mock(t, prisma.managedEventSubmission, "upsert", async ({ create }) => ({
    ...create,
    id: randomUUID(),
  }));
  const app = await buildApp();
  t.after(() => app.close());
  const statusUrl = `/api/admin/events/${event.id}/status`;
  const patch = (payload, headers = mutation) =>
    app.inject({ method: "PATCH", url: statusUrl, headers, payload });
  assert.equal(
    (
      await patch(
        { isOpen: false },
        { origin: mutation.origin, "x-vgg-admin": "1" },
      )
    ).statusCode,
    401,
  );
  assert.equal((await patch({ isOpen: false }, cookie)).statusCode, 403);
  manager = false;
  assert.equal((await patch({ isOpen: false })).statusCode, 403);
  manager = true;
  assert.equal((await patch({ isOpen: false })).statusCode, 200);
  const payload = {
    requestId: randomUUID(),
    locale: "vi",
    sessionIds: ["morning"],
    answers: { name: "An", email: "an@example.com", interest: ["mba"] },
    consent: true,
  };
  const submit = () =>
    app.inject({
      method: "POST",
      url: `/api/public/events/${event.id}/registrations`,
      payload: { ...payload, requestId: randomUUID() },
    });
  assert.equal((await submit()).statusCode, 409);
  assert.equal(
    (await app.inject(`/api/public/events/${event.id}`)).statusCode,
    200,
  );
  assert.equal(
    (await patch({ visibility: "PRIVATE", isOpen: true })).statusCode,
    200,
  );
  assert.equal(
    (await app.inject(`/api/public/events/${event.id}`)).statusCode,
    404,
  );
  assert.equal((await app.inject("/api/public/events")).json().data.total, 0);
  assert.equal((await submit()).statusCode, 404);
  assert.equal((await patch({ visibility: "PUBLIC" })).statusCode, 200);
  assert.equal((await submit()).statusCode, 201);
  assert.equal((await patch({ visibility: "unknown" })).statusCode, 400);
});

test("registration rejects disabled, expired or foreign sessions and malformed answers", async (t) => {
  const event = { ...definition(), id: randomUUID() };
  mock(t, prisma.managedEvent, "findUnique", async () => event);
  mock(t, prisma.managedEventSubmission, "findUnique", async () => null);
  mock(t, prisma.managedEventSubmission, "upsert", async () => {
    assert.fail("Invalid submissions must not persist");
  });
  const app = await buildApp();
  t.after(() => app.close());
  const payload = {
    requestId: randomUUID(),
    locale: "vi",
    sessionIds: ["morning"],
    answers: { name: "An", email: "an@example.com", interest: ["mba"] },
    consent: true,
  };
  const url = `/api/public/events/${event.id}/registrations`;
  for (const invalid of [
    { ...payload, sessionIds: ["foreign"] },
    { ...payload, consent: false },
    { ...payload, answers: { ...payload.answers, interest: ["foreign"] } },
  ])
    assert.equal(
      (await app.inject({ method: "POST", url, payload: invalid })).statusCode,
      422,
    );
  event.registrationEnabled = false;
  assert.equal(
    (await app.inject({ method: "POST", url, payload })).statusCode,
    409,
  );
  event.registrationEnabled = true;
  event.sessions[0].date = "2000-01-01";
  assert.equal(
    (await app.inject({ method: "POST", url, payload })).statusCode,
    422,
  );
});
