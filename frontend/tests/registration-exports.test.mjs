import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(path, imports = {}) {
  const exports = {};
  const compiled = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("exports", "require", compiled)(exports, (name) => {
    if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
    return imports[name];
  });
  return exports;
}
const knowledge = load("../../shared/knowledge-registration.ts");
const {
  knowledgeRegistrationExport,
  infoSessionRegistrationExport,
  managedRegistrationExport,
  collectRegistrationPages,
  combineRegistrationExports,
} = load("../../cms/src/features/consultation-admin/registration-exports.ts", {
  "../../../../shared/knowledge-registration": knowledge,
  "./api": {
    displayDate: (value) => new Date(value).toISOString(),
    statuses: { NEW: "Mới đăng ký" },
  },
});
const { createXlsx } = load("../../cms/src/lib/create-xlsx.ts");
const createdAt = "2026-12-14T00:00:00.000Z";

test("combined event export preserves different questions and repeated labels", () => {
  const combined = combineRegistrationExports([
    {
      headers: ["Event", "Name", "Question", "Question"],
      widths: [30, 30, 30, 30],
      rows: [["A", "User 1", "First", "Second"]],
    },
    {
      headers: ["Name", "Event", "New question"],
      widths: [30, 30, 30],
      rows: [["User 2", "B", "New answer"]],
    },
  ]);
  assert.deepEqual(combined.headers, ["Event", "Name", "Question", "Question", "New question"]);
  assert.deepEqual(combined.rows, [
    ["A", "User 1", "First", "Second", ""],
    ["B", "User 2", "", "", "New answer"],
  ]);
});

test("knowledge export retains all personal and education fields, zero tuition and attachment links", () => {
  const fields = [
    ...knowledge.personalFields,
    ...knowledge.educationFields,
    ...knowledge.secondEducationFields,
  ];
  const details = Object.fromEntries(fields.map(([key]) => [key, `value:${key}`]));
  Object.assign(details, {
    courses: ["A", "B"],
    estimatedTuition: 0,
    schedule: "weekend-online",
    note: "Lưu ý",
    extraField: "new",
    captchaToken: "secret",
  });
  const entry = {
    id: "r1",
    fullName: "Name",
    citizenId: "001234567890",
    phone: "0900000000",
    email: "a@test.vn",
    graduateMajor: "Major",
    masterProgramme: "MBA",
    createdAt,
    details,
    attachments: [{ id: "file1", field: "secondDiploma", filename: "degree.pdf" }],
  };
  const sheet = knowledgeRegistrationExport(
    [entry],
    (id) => `https://cms.example/cms/api/admin/files/${id}`,
  );
  const row = sheet.rows[0];
  for (const [key] of fields) assert.ok(row.includes(entry[key] ?? details[key]), key);
  assert.ok(row.includes("A; B"));
  assert.equal(row[sheet.vndColumn], 0);
  assert.ok(row.includes(knowledge.knowledgeHours));
  assert.ok(row.includes("Lưu ý"));
  assert.ok(row.includes("degree.pdf"));
  assert.ok(row.includes("https://cms.example/cms/api/admin/files/file1"));
  assert.ok(row.includes("new"));
  assert.ok(!row.includes("secret"));
  assert.equal(sheet.headers.length, row.length);
  assert.equal(new Set(sheet.headers).size, sheet.headers.length);
});

test("Info Session export includes all answers, contact details, consent and session times", () => {
  const sheet = infoSessionRegistrationExport(
    [
      {
        id: "r",
        fullName: "Name",
        email: "a@b.vn",
        phone: "0900",
        programme: "mba",
        sessionIds: ["s1", "removed"],
        status: "NEW",
        createdAt,
        isVluAlumnus: false,
        applicationStage: "tim-hieu",
        question: "Học phí?",
        notes: "Gọi lại",
        consentVersion: "v1",
        consentAt: createdAt,
        attribution: { utm_source: "fb", utm_content: "banner" },
      },
    ],
    {
      sessions: [
        {
          id: "s1",
          startsAt: "2026-12-18T13:30:00+07:00",
          time: "13:30–15:00",
          title: "Tư vấn",
          programs: [["mba", "Quản trị kinh doanh"]],
        },
      ],
    },
  );
  const row = sheet.rows[0];
  for (const value of ["Không", "Học phí?", "Gọi lại", "v1", "fb", "banner", "Quản trị kinh doanh"])
    assert.ok(row.includes(value), value);
  assert.match(row[7], /18\/12\/2026 13:30–15:00/);
  assert.match(row[7], /removed/);
  assert.equal(sheet.headers.length, row.length);
});

test("custom event exports every question, multi-select labels, optional answers and historical fields", () => {
  const event = {
    id: "e",
    title: "Event",
    sessions: [
      { id: "s", date: "2026-12-18", startTime: "13:00", endTime: "15:00", location: "Room" },
    ],
    formDesign: { sections: [{ id: "section", title: "Thông tin" }] },
    fields: [
      { id: "name", label: "Họ tên", options: [], sectionId: "section" },
      {
        id: "choices",
        label: "Ngành",
        options: [
          { id: "a", label: "Kế toán", enLabel: "Accounting" },
          { id: "b", label: "Luật", enLabel: "Law" },
        ],
      },
      { id: "optional", label: "Ghi chú", options: [] },
    ],
  };
  const sheet = managedRegistrationExport(
    [
      {
        id: "r",
        answers: { name: "Name", choices: ["a", "b"], deletedQuestion: "Old answer" },
        sessionIds: ["s"],
        locale: "en",
        createdAt,
      },
    ],
    event,
  );
  assert.ok(sheet.headers.includes("Thông tin / Họ tên"));
  assert.ok(sheet.rows[0].includes("Accounting; Law"));
  assert.ok(sheet.rows[0].includes("Old answer"));
  assert.equal(sheet.rows[0][sheet.headers.indexOf("Ghi chú")], "");
  assert.match(sheet.rows[0][5], /18\/12\/2026 13:00–15:00 · Room/);
  assert.equal(sheet.headers.length, sheet.rows[0].length);
});

test("registration export loads every page and rejects incomplete, duplicate or changed results", async () => {
  const rows = Array.from({ length: 205 }, (_, i) => ({ id: String(i) }));
  assert.deepEqual(
    await collectRegistrationPages(async (page) => ({
      items: rows.slice((page - 1) * 100, page * 100),
      total: 205,
      totalPages: 3,
    })),
    rows,
  );
  await assert.rejects(
    collectRegistrationPages(async () => ({ items: rows.slice(0, 1), total: 205, totalPages: 1 })),
    /Chưa tải đủ/,
  );
  await assert.rejects(
    collectRegistrationPages(async () => ({ items: [{ id: "same" }], total: 2, totalPages: 2 })),
    /trùng hoặc thiếu/,
  );
  await assert.rejects(
    collectRegistrationPages(async (page) => ({
      items: [{ id: String(page) }],
      total: page,
      totalPages: 2,
    })),
    /đã thay đổi/,
  );
  await assert.rejects(
    collectRegistrationPages(async (page) => {
      if (page === 2) throw new Error("offline");
      return { items: [rows[0]], total: 2, totalPages: 2 };
    }),
    /offline/,
  );
});

test("XLSX preserves leading zero identifiers, literal formulas, wide columns and clickable file URLs", async () => {
  const rows = [
    { values: Array.from({ length: 35 }, (_, i) => `Column ${i}`), style: 2 },
    {
      values: ["001234567890", '=HYPERLINK("bad")', "https://cms.example/file?id=1&x=2", 0],
      style: 3,
    },
  ];
  const blob = createXlsx(rows, {
    widths: Array(35).fill(30),
    mergeTitle: false,
    frozenRows: 1,
    vndColumn: 3,
    hyperlinkColumns: [2],
  });
  const buffer = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(buffer.buffer);
  const files = {};
  for (let offset = 0; view.getUint32(offset, true) === 0x04034b50;) {
    const length = view.getUint32(offset + 18, true),
      nameSize = view.getUint16(offset + 26, true),
      extraSize = view.getUint16(offset + 28, true);
    const start = offset + 30 + nameSize + extraSize;
    files[new TextDecoder().decode(buffer.slice(offset + 30, offset + 30 + nameSize))] =
      new TextDecoder().decode(buffer.slice(start, start + length));
    offset = start + length;
  }
  const xml = files["xl/worksheets/sheet1.xml"];
  assert.match(xml, /A1:AI2/);
  assert.match(xml, /001234567890/);
  assert.match(xml, /=HYPERLINK\(&quot;bad&quot;\)/);
  assert.doesNotMatch(xml, /<f>/);
  assert.match(xml, /<c r="D2" s="4"><v>0<\/v>/);
  assert.match(xml, /hyperlink ref="C2"/);
  assert.match(
    files["xl/worksheets/_rels/sheet1.xml.rels"],
    /Target="https:\/\/cms.example\/file\?id=1&amp;x=2" TargetMode="External"/,
  );
});
