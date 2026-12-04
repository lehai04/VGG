import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const modules = new Map();
function load(file) {
  if (file.endsWith(".json")) return JSON.parse(readFileSync(file, "utf8"));
  if (modules.has(file)) return modules.get(file).exports;
  const record = { exports: {} };
  modules.set(file, record);
  const compiled = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const require = (name) => {
    const target = name.startsWith("@/") ? path.join(src, name.slice(2)) : path.resolve(path.dirname(file), name);
    return load(target.endsWith(".json") ? target : `${target}.ts`);
  };
  new Function("require", "exports", "module", compiled)(require, record.exports, record);
  return record.exports;
}
function strings(value) {
  if (typeof value === "string") return [value, ...value.split(/\n+/).filter(Boolean)];
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(strings);
}
const { websiteCopy } = load(path.join(src, "i18n/website-copy.ts"));
const { loadProgrammeCopy } = load(path.join(src, "i18n/programme-copy.ts"));

for (const id of ["tam-ly-hoc", "truyen-thong-da-phuong-tien"]) {
  test(`${id}: English covers overview, outcomes, admissions, careers, curricula and FAQ while Vietnamese is preserved`, async () => {
    const dictionary = await loadProgrammeCopy(id);
    assert.ok(dictionary);
    const english = websiteCopy("en", `/en/programmes/${id}`, dictionary);
    const vietnamese = websiteCopy("vi", `/vi/programmes/${id}`, dictionary);
    const sourceModule = load(path.join(src, `data/programmes/${id}.ts`));
    const content = Object.values(sourceModule).map((value) => typeof value === "function" ? value() : value);
    for (const component of ["ProgrammeDetailPage", "ProgrammeCurriculumGroups", "ProgrammeSupplementaryContent"]) {
      const file = path.join(src, `features/programmes/components/${component}.tsx`);
      const syntax = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const collect = (node) => {
        if (ts.isStringLiteral(node) && /[À-ỹĐđ]/u.test(node.text)) content.push(node.text);
        ts.forEachChild(node, collect);
      };
      collect(syntax);
    }
    for (const source of new Set(strings(content))) {
      assert.equal(vietnamese(source), source);
      if (/[À-ỹĐđ]/u.test(source) && !source.startsWith("/")) {
        assert.notEqual(english(source), source, `Untranslated: ${source}`);
      }
    }
    assert.equal(english("Tiếng Việt"), "Vietnamese");
    assert.equal(english("60 tín chỉ"), "60 credits");
    const tuition = id === "tam-ly-hoc" ? "Chưa có thông tin" : "Chưa có thông tin xác nhận";
    assert.equal(english(tuition), id === "tam-ly-hoc" ? "Information not yet available" : "Information not yet confirmed");
    assert.equal(english("02 định hướng"), "02 tracks");
    const programme = Object.values(sourceModule).find((value) => value && typeof value === "object" && value.id === id);
    const pageContent = Object.values(sourceModule).find((value) => value && typeof value === "object" && value.section05);
    const durationAnswer = pageContent.faq.faqs.find((faq) => faq.question.includes("Thời gian đào tạo"));
    assert.match(english(durationAnswer.answer), id === "tam-ly-hoc" ? /20 months.*5 semesters.*53 credits.*60 credits/ : /18 months.*50 credits.*24 months.*60 credits/);
    assert.equal(english(programme.title), id === "tam-ly-hoc" ? "Psychology" : "Multimedia communication");
  });
}

test("the shared catalogue translates the two programme names without a detail dictionary", () => {
  const t = websiteCopy("en", "/en/programmes");
  assert.equal(t("Tâm lý học"), "Psychology");
  assert.equal(t("Truyền thông đa phương tiện"), "Multimedia communication");
});
