import { z } from "zod";
import { cleanEventHtml } from "./event-html.js";

const key = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const label = z.string().trim().min(1).max(250);
const html = z.string().max(30000).transform(cleanEventHtml);
const imageUrl = z
  .string()
  .max(1000)
  .refine(
    (value) =>
      !value ||
      /^\/(?!\/)[^\s\\<>]*$/.test(value) ||
      /^https:\/\/[^\s<>]+$/.test(value),
    "Đường dẫn ảnh không hợp lệ.",
  );
export const formDesignInput = z
  .strictObject({
    scheduleTitle: z.string().trim().min(1).max(250).default("Lịch tổ chức"),
    enScheduleTitle: z
      .string()
      .trim()
      .min(1)
      .max(250)
      .default("Event schedule"),
    scheduleHtml: html.default(""),
    enScheduleHtml: html.default(""),
    showSessionSelection: z.boolean().default(true),
    theme: z.enum(["rose", "ocean", "forest", "minimal"]).default("rose"),
    accentColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .default("#d71936"),
    titleHtml: html.default(""),
    enTitleHtml: html.default(""),
    introductionHtml: html.default(""),
    enIntroductionHtml: html.default(""),
    sections: z
      .array(
        z.strictObject({
          id: key,
          title: label,
          enTitle: label,
          titleHtml: html.optional(),
          enTitleHtml: html.optional(),
          descriptionHtml: html.default(""),
          enDescriptionHtml: html.default(""),
          showSessions: z.boolean().default(false),
        }),
      )
      .max(30)
      .default([]),
    support: z
      .strictObject({
        title: z.string().max(250).default("Cần hỗ trợ?"),
        enTitle: z.string().max(250).default("Need help?"),
        phone: z
          .string()
          .max(30)
          .regex(/^[+0-9 ().-]*$/)
          .default(""),
        email: z.union([z.literal(""), z.email()]).default(""),
        bodyHtml: html.default(""),
        enBodyHtml: html.default(""),
        imageUrl: imageUrl.default(""),
        imageAlt: z.string().max(500).default(""),
        enImageAlt: z.string().max(500).default(""),
      })
      .default({
        title: "Cần hỗ trợ?",
        enTitle: "Need help?",
        phone: "",
        email: "",
        bodyHtml: "",
        enBodyHtml: "",
        imageUrl: "",
        imageAlt: "",
        enImageAlt: "",
      }),
  })
  .refine(
    (d) => new Set(d.sections.map((s) => s.id)).size === d.sections.length,
    "Mã section bị trùng.",
  )
  .refine(
    (d) => d.sections.filter((s) => s.showSessions).length <= 1,
    "Chỉ đặt khối chọn lịch trong một section.",
  );
const uniqueIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;
export const sessionInput = z
  .strictObject({
    id: key,
    date: z.iso.date(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.union([
      z.literal(""),
      z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    ]),
    location: z.string().trim().min(1).max(500),
    enLocation: z.string().trim().min(1).max(500),
    title: z.string().max(250).optional(),
    enTitle: z.string().max(250).optional(),
    summaryHtml: html.optional(),
    enSummaryHtml: html.optional(),
  })
  .refine(
    (s) => !s.endTime || s.endTime > s.startTime,
    "Giờ kết thúc phải sau giờ bắt đầu.",
  );
export const fieldInput = z
  .strictObject({
    id: key.refine(
      (id) =>
        ![
          "sessionIds",
          "consent",
          "website",
          "__proto__",
          "constructor",
          "prototype",
        ].includes(id),
      "Mã câu hỏi không hợp lệ.",
    ),
    type: z.enum([
      "text",
      "textarea",
      "email",
      "tel",
      "number",
      "date",
      "single",
      "multiple",
      "select",
      "rating",
    ]),
    label,
    enLabel: label,
    required: z.boolean(),
    sectionId: key.optional(),
    width: z.enum(["full", "half"]).optional(),
    labelHtml: html.optional(),
    enLabelHtml: html.optional(),
    options: z
      .array(z.strictObject({ id: key, label, enLabel: label }))
      .max(50),
  })
  .refine(
    (f) =>
      !["single", "multiple", "select"].includes(f.type) ||
      f.options.length >= 2,
    "Câu hỏi lựa chọn cần ít nhất hai đáp án.",
  )
  .refine((f) => uniqueIds(f.options), "Mã đáp án bị trùng.");
export const managedEventInput = z
  .strictObject({
    isOpen: z.boolean().default(true),
    visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
    title: label,
    enTitle: label,
    description: z
      .string()
      .trim()
      .min(1)
      .max(30000)
      .transform(cleanEventHtml)
      .refine(
        (v) => v.replace(/<[^>]*>/g, "").trim().length > 0,
        "Nhập mô tả tiếng Việt.",
      ),
    enDescription: z
      .string()
      .trim()
      .min(1)
      .max(30000)
      .transform(cleanEventHtml)
      .refine(
        (v) => v.replace(/<[^>]*>/g, "").trim().length > 0,
        "Nhập mô tả tiếng Anh.",
      ),
    formDesign: formDesignInput.optional(),
    sessions: z
      .array(sessionInput)
      .max(100)
      .refine(uniqueIds, "Mã lịch tổ chức bị trùng."),
    registrationEnabled: z.boolean(),
    fields: z
      .array(fieldInput)
      .max(50)
      .refine(uniqueIds, "Mã câu hỏi bị trùng."),
  })
  .refine(
    (e) =>
      e.formDesign?.showSessionSelection === false || e.sessions.length > 0,
    "Thêm ít nhất một buổi khi bật chọn buổi tham dự.",
  )
  .refine(
    (e) => !e.registrationEnabled || e.fields.length > 0,
    "Thêm ít nhất một câu hỏi đăng ký.",
  )
  .refine(
    (e) =>
      !e.formDesign?.sections.length ||
      e.fields.every(
        (f) =>
          f.sectionId &&
          e.formDesign!.sections.some((s) => s.id === f.sectionId),
      ),
    "Câu hỏi phải thuộc một section trong form.",
  );
export type ManagedEventInput = z.infer<typeof managedEventInput>;
export const submissionInput = z.strictObject({
  requestId: z.uuid(),
  locale: z.enum(["vi", "en"]),
  sessionIds: z
    .array(key)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length),
  answers: z.record(
    key,
    z.union([z.string().trim().max(3000), z.array(key).max(50)]),
  ),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});
export function validateAnswers(
  fields: ManagedEventInput["fields"],
  answers: z.infer<typeof submissionInput>["answers"],
) {
  if (Object.keys(answers).some((id) => !fields.some((f) => f.id === id)))
    return false;
  return fields.every((field) => {
    const value = answers[field.id];
    if (
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0)
    )
      return !field.required;
    const choices = new Set(field.options.map((o) => o.id));
    if (field.type === "multiple")
      return (
        Array.isArray(value) &&
        new Set(value).size === value.length &&
        value.every((v) => choices.has(v))
      );
    if (typeof value !== "string") return false;
    if (["single", "select"].includes(field.type)) return choices.has(value);
    if (field.type === "email") return z.email().safeParse(value).success;
    if (field.type === "tel") return /^\+?[0-9 ().-]{8,30}$/.test(value);
    if (field.type === "number")
      return value !== "" && Number.isFinite(Number(value));
    if (field.type === "rating") return /^[1-5]$/.test(value);
    if (field.type === "date") return z.iso.date().safeParse(value).success;
    return true;
  });
}
