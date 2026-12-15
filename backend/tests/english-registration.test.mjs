import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {
  emptyEnglishValues,
  validateEnglishValues,
  normalizePhone,
  transferReference,
} from "../dist/modules/english/validation.js";

const values = {
  ...emptyEnglishValues,
  fullName: "Nguyễn Văn An",
  birthDate: "13/02/2000",
  birthplace: "TP. Hồ Chí Minh",
  gender: "Nam",
  citizenId: "079200003567",
  identityIssuedDate: "13/02/2023",
  identityIssuedAt: "Cục QLHCVTTXH",
  phone: "0909828000",
  email: "nguyenvanan@example.com",
  kind: "both",
};
test("English form checks CCCD year/gender, phone normalization, dates, email and transfer reference", () => {
  assert.deepEqual(validateEnglishValues(values), {});
  for (const citizenId of [
    "07920000356",
    "0792000035678",
    "07920000356a",
    "000200003567",
    "111111111111",
    "079197003567",
    "079300003567",
  ])
    assert.ok(
      validateEnglishValues({ ...values, citizenId }).citizenId,
      citizenId,
    );
  assert.ok(validateEnglishValues({ ...values, gender: "Nữ" }).citizenId);
  assert.equal(normalizePhone("+84 909 828 000"), values.phone);
  for (const phone of [
    "0123456789",
    "090982800",
    "09098280000",
    "090982abcd",
    "+84909828000abc",
  ])
    assert.ok(validateEnglishValues({ ...values, phone }).phone, phone);
  assert.equal(
    validateEnglishValues({ ...values, phone: "+84 909 828 000" }).phone,
    undefined,
  );
  for (const birthDate of [
    "31/02/2000",
    "29/02/2001",
    "2000-02-13",
    "01/01/2099",
  ])
    assert.ok(validateEnglishValues({ ...values, birthDate }).birthDate);
  assert.ok(
    validateEnglishValues({ ...values, identityIssuedDate: "01/01/1990" })
      .identityIssuedDate,
  );
  assert.ok(
    validateEnglishValues({ ...values, identityIssuedDate: "01/01/2099" })
      .identityIssuedDate,
  );
  assert.ok(validateEnglishValues({ ...values, fullName: "An123" }).fullName);
  assert.ok(validateEnglishValues({ ...values, email: "a@b" }).email);
  assert.deepEqual(
    validateEnglishValues({
      ...values,
      documentType: "passport",
      citizenId: "B1234567",
    }),
    {},
  );
  assert.equal(
    transferReference("  Đặng Thị Ánh  ", "079300003567"),
    "SDH-AVDV-DANGTHIANH-079300003567",
  );
  assert.ok(
    Object.keys(validateEnglishValues(emptyEnglishValues)).length >= 10,
  );
});

process.env.DATABASE_URL ||= "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.NODE_ENV = "test";
process.env.CMS_APP_URL ||= "http://localhost:3001";
const { buildApp } = await import("../dist/app.js");
const { prisma } = await import("../dist/shared/database/prisma.js");

test("English API requires valid identity and both files, calculates fees server-side and supports safe retries", async (t) => {
  const original = {
    create: prisma.englishRegistration.create,
    findUnique: prisma.englishRegistration.findUnique,
    list: prisma.englishRegistration.findMany,
    count: prisma.englishRegistration.count,
    file: prisma.englishAttachment.findUnique,
    session: prisma.consultationSession.findUnique,
  };
  const records = new Map();
  t.after(() => {
    prisma.englishRegistration.create = original.create;
    prisma.englishRegistration.findUnique = original.findUnique;
    prisma.englishRegistration.findMany = original.list;
    prisma.englishRegistration.count = original.count;
    prisma.englishAttachment.findUnique = original.file;
    prisma.consultationSession.findUnique = original.session;
  });
  prisma.englishRegistration.findUnique = async ({ where }) =>
    records.get(where.requestId) ?? null;
  prisma.englishRegistration.create = async ({ data }) => {
    const item = { id: randomUUID(), ...data };
    records.set(data.requestId, item);
    return { id: item.id };
  };
  prisma.englishRegistration.findMany = async ({ where } = {}) =>
    [...records.values()]
      .filter((item) => !where || where.id.in.includes(item.id))
      .map(({ attachments, ...item }) => ({
        ...item,
        attachments: attachments.create.map(({ bytes, ...file }) => ({
          ...file,
          id: randomUUID(),
        })),
      }));
  prisma.englishRegistration.count = async () => records.size;
  let fileMediaType = "image/png";
  prisma.englishAttachment.findUnique = async () => ({
    filename: "anh-the.png",
    bytes: portrait,
    mediaType: fileMediaType,
  });
  let permission = true;
  prisma.consultationSession.findUnique = async () => ({
    expiresAt: new Date(Date.now() + 60000),
    staff: { disabled: false, canManageContent: permission },
  });
  const portrait = await sharp({
    create: { width: 30, height: 40, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const app = await buildApp();
  t.after(() => app.close());
  const url = "/api/public/english-registrations";
  async function submit({
    overrides = {},
    photo = portrait,
    proof = true,
    requestId = randomUUID(),
    duplicate = false,
  } = {}) {
    const body = new FormData();
    for (const [key, value] of Object.entries({
      ...values,
      requestId,
      consent: "yes",
      website: "",
      ...overrides,
    }))
      body.set(key, value);
    if (photo)
      body.append(
        "portrait",
        new Blob([photo], { type: "image/png" }),
        "portrait.png",
      );
    if (duplicate)
      body.append("portrait", new Blob([portrait]), "portrait2.png");
    if (proof)
      body.append(
        "paymentProof",
        new Blob(["%PDF-1.4\n%%EOF\n"], { type: "application/pdf" }),
        "proof.pdf",
      );
    const request = new Request("http://localhost" + url, {
      method: "POST",
      body,
    });
    // Separate addresses keep this validation test independent from rate-limit tests.
    return app.inject({
      method: "POST",
      url,
      remoteAddress: `10.0.0.${++counter}`,
      headers: Object.fromEntries(request.headers),
      payload: Buffer.from(await request.arrayBuffer()),
    });
  }
  let counter = 1;
  for (const overrides of [
    { citizenId: "07920000000" },
    { phone: "0123456789" },
    { consent: "no" },
    { documentType: "" },
  ]) {
    assert.equal((await submit({ overrides })).statusCode, 400);
  }
  assert.ok(
    [400, 413].includes(
      (await submit({ overrides: { amount: "1" } })).statusCode,
    ),
  );
  assert.equal(
    (await submit({ photo: null })).json().errors.portrait.includes("ảnh"),
    true,
  );
  assert.equal((await submit({ proof: false })).statusCode, 400);
  assert.equal((await submit({ duplicate: true })).statusCode, 400);
  assert.equal(
    (await submit({ photo: Buffer.from("not an image") })).statusCode,
    400,
  );
  assert.equal(
    (await submit({ photo: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) }))
      .statusCode,
    400,
  );
  assert.equal(
    (await submit({ photo: Buffer.alloc(5 * 1024 * 1024 + 1) })).statusCode,
    413,
  );
  assert.equal(records.size, 0);
  const requestId = randomUUID();
  const first = await submit({ requestId });
  assert.equal(first.statusCode, 201);
  const saved = records.get(requestId);
  assert.equal(saved.amount, 2_000_000);
  assert.equal(saved.reference, "SDH-AVDV-NGUYENVANAN-079200003567");
  assert.equal(saved.details.paymentStatus, "PENDING_REVIEW");
  assert.deepEqual(
    Buffer.from(
      saved.attachments.create.find((file) => file.field === "portrait").bytes,
    ),
    portrait,
  );
  const retry = await submit({ requestId });
  assert.equal(retry.statusCode, 200);
  assert.equal(retry.json().data.id, first.json().data.id);
  assert.equal(records.size, 1);
  assert.equal(
    (await submit({ requestId, overrides: { kind: "exam" } })).statusCode,
    409,
  );
  const admin = "/api/admin/english-registrations";
  assert.equal((await app.inject({ url: admin })).statusCode, 401);
  const headers = { cookie: `vgg_consultation_session=${"a".repeat(64)}` };
  assert.equal(
    (await app.inject({ url: admin, headers })).json().data.items.length,
    1,
  );
  const fileUrl = `${admin}/file/${randomUUID()}`;
  assert.equal((await app.inject({ url: fileUrl })).statusCode, 401);
  assert.deepEqual(
    (await app.inject({ url: fileUrl, headers })).rawPayload,
    portrait,
  );
  const preview = await app.inject({ url: `${fileUrl}?preview=1`, headers });
  assert.equal(preview.statusCode, 200);
  assert.match(preview.headers["content-type"], /^image\/png/);
  assert.equal(preview.headers["x-image-width"], "30");
  assert.equal(preview.headers["x-image-height"], "40");
  assert.equal(
    preview.headers["content-disposition"],
    "inline; filename=preview.png",
  );
  assert.equal((await sharp(preview.rawPayload).metadata()).height, 40);
  assert.equal(
    (await app.inject({ url: `${fileUrl}?preview=1` })).statusCode,
    401,
  );
  fileMediaType = "application/pdf";
  assert.equal(
    (await app.inject({ url: `${fileUrl}?preview=1`, headers })).statusCode,
    415,
  );
  fileMediaType = "image/png";
  const exportRequest = {
    url: `${admin}/export`,
    method: "POST",
    headers: {
      ...headers,
      origin: new URL(process.env.CMS_APP_URL).origin,
      "x-vgg-admin": "1",
    },
    payload: { ids: [saved.id] },
  };
  const exported = await app.inject(exportRequest);
  assert.equal(exported.statusCode, 200);
  const exportedItem = exported.json().data.items[0];
  assert.equal(exportedItem.citizenId, values.citizenId);
  assert.equal(exportedItem.details.birthDate, values.birthDate);
  assert.equal(exportedItem.attachments[0].mediaType.length > 0, true);
  assert.equal(exportedItem.attachments[0].bytes, undefined);
  assert.equal(
    (await app.inject({ ...exportRequest, payload: { ids: [randomUUID()] } }))
      .statusCode,
    409,
  );
  assert.equal(
    (await app.inject({ ...exportRequest, payload: { ids: [] } })).statusCode,
    400,
  );
  assert.equal(
    (
      await app.inject({
        ...exportRequest,
        headers: {
          origin: new URL(process.env.CMS_APP_URL).origin,
          "x-vgg-admin": "1",
        },
      })
    ).statusCode,
    401,
  );
  permission = false;
  assert.equal((await app.inject({ url: admin, headers })).statusCode, 403);
  assert.equal((await app.inject({ url: fileUrl, headers })).statusCode, 403);
  assert.equal((await app.inject({ ...exportRequest })).statusCode, 403);
  assert.equal(
    (await app.inject({ url: `${fileUrl}?preview=1`, headers })).statusCode,
    403,
  );
});
