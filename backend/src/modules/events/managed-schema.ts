import { z } from "zod";

const key = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const label = z.string().trim().min(1).max(250);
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
    ]),
    label,
    enLabel: label,
    required: z.boolean(),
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
    title: label,
    enTitle: label,
    description: z.string().trim().min(1).max(30000),
    enDescription: z.string().trim().min(1).max(30000),
    sessions: z
      .array(sessionInput)
      .min(1)
      .max(100)
      .refine(uniqueIds, "Mã lịch tổ chức bị trùng."),
    registrationEnabled: z.boolean(),
    fields: z
      .array(fieldInput)
      .max(50)
      .refine(uniqueIds, "Mã câu hỏi bị trùng."),
  })
  .refine(
    (e) => !e.registrationEnabled || e.fields.length > 0,
    "Thêm ít nhất một câu hỏi đăng ký.",
  );
export type ManagedEventInput = z.infer<typeof managedEventInput>;
export const submissionInput = z.strictObject({
  requestId: z.uuid(),
  locale: z.enum(["vi", "en"]),
  sessionIds: z
    .array(key)
    .min(1)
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
    if (field.type === "date") return z.iso.date().safeParse(value).success;
    return true;
  });
}
