import assert from "node:assert/strict";
import test from "node:test";
import { knowledgeAttachmentType } from "../dist/modules/knowledge/attachment-type.js";

test("PDF headers tolerate exporter whitespace and UTF-8 BOM", () => {
  for (const prefix of ["", "\n", "\r\n", " \t\f\r\n", "\uFEFF", "\uFEFF\n"]) {
    assert.equal(knowledgeAttachmentType(Buffer.from(`${prefix}%PDF-1.7\n`)), "application/pdf");
  }
});

test("non-PDF content and excessive prefixes remain rejected", () => {
  for (const content of ["", "CV.pdf", "<html>%PDF-1.7", "garbage\n%PDF-1.7", " ".repeat(1024) + "%PDF-1.7", "%PDF"]) {
    assert.equal(knowledgeAttachmentType(Buffer.from(content)), undefined);
  }
});

test("JPEG and PNG signatures still require the correct file header", () => {
  assert.equal(knowledgeAttachmentType(Uint8Array.from([255, 216, 255, 224])), "image/jpeg");
  assert.equal(knowledgeAttachmentType(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])), "image/png");
  assert.equal(knowledgeAttachmentType(Uint8Array.from([10, 255, 216, 255])), undefined);
});
