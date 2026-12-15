import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { defaultNextMove, type NextMoveConfig } from "./next-move-schedule.js";

export const nextMoveConfigKey = "event.next-move.configuration";
const text = z.string().trim().min(1).max(250);
const timestamp = z.iso
  .datetime({ offset: true })
  .refine((v) => v.endsWith("+07:00"), "Nhập giờ Việt Nam (UTC+7).");
const nextMoveSessionInput = z
  .strictObject({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    title: text,
    enTitle: text,
    short: text,
    enShort: text,
    summary: z.string().max(5000),
    enSummary: z.string().max(5000),
    day: z.string().max(2),
    time: z.string().max(30),
    startsAt: timestamp,
    endsAt: timestamp,
    reason: z.string().max(2000),
    programs: z
      .array(z.tuple([z.string().regex(/^[a-z0-9-]{1,190}$/), text]))
      .max(100),
    enPrograms: z
      .array(z.tuple([z.string().regex(/^[a-z0-9-]{1,190}$/), text]))
      .max(100)
      .default([]),
  })
  .refine(
    (s) =>
      s.endsAt > s.startsAt &&
      s.endsAt.slice(0, 10) === s.startsAt.slice(0, 10),
    "Giờ kết thúc phải sau giờ bắt đầu trong cùng ngày.",
  )
  .transform((s) => ({
    ...s,
    day: s.startsAt.slice(8, 10),
    time: `${s.startsAt.slice(11, 16)}–${s.endsAt.slice(11, 16)}`,
  }));

export const nextMoveConfigInput = z
  .strictObject({
    isOpen: z.boolean().default(true),
    visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
    id: z.literal(defaultNextMove.id),
    consentVersion: z.literal(defaultNextMove.consentVersion),
    name: text,
    label: text,
    enLabel: text,
    introduction: z.string().trim().max(5000),
    enIntroduction: z.string().trim().max(5000),
    supportPhone: z
      .string()
      .max(30)
      .regex(/^[+0-9 ().-]*$/),
    supportEmail: z.union([z.literal(""), z.email()]),
    closesAt: z.iso.datetime({ offset: true }),
    scheduleNote: z.string().max(2000),
    archivedSessions: z
      .array(nextMoveSessionInput)
      .max(30)
      .default(() =>
        defaultNextMove.archivedSessions.map((s) =>
          nextMoveSessionInput.parse(s),
        ),
      ),
    sessions: z
      .array(nextMoveSessionInput)
      .min(1, "Thêm ít nhất một buổi tổ chức trước khi lưu Info Session.")
      .max(30),
  })
  .superRefine((config, context) => {
    config.sessions.forEach((session, index) => {
      if (!session.programs.length)
        context.addIssue({
          code: "custom",
          path: ["sessions", index, "programs"],
          message: `Buổi ${index + 1} (${session.title}) chưa có ngành. Hãy thêm ngành, chuyển ngành từ buổi khác sang hoặc bỏ buổi này trước khi lưu.`,
        });
    });
  })
  .refine(
    (c) =>
      new Set([...c.sessions, ...c.archivedSessions].map((s) => s.id)).size ===
      c.sessions.length + c.archivedSessions.length,
    "Mã buổi bị trùng.",
  )
  .refine((c) => {
    const ids = c.sessions.flatMap((s) => s.programs.map(([id]) => id));
    return new Set(ids).size === ids.length;
  }, "Mỗi ngành chỉ được đặt trong một buổi.")
  .refine(
    (c) =>
      c.sessions.every((s) => Date.parse(s.startsAt) <= Date.parse(c.closesAt)),
    "Hạn đăng ký phải sau thời điểm bắt đầu các buổi.",
  );

export async function readNextMoveConfiguration(): Promise<{
  item: NextMoveConfig;
  revision: string | null;
}> {
  const row = await prisma.siteContent.findUnique({
    where: { key: nextMoveConfigKey },
  });
  return row
    ? {
        item: nextMoveConfigInput.parse(row.value),
        revision: row.updatedAt.toISOString(),
      }
    : { item: defaultNextMove, revision: null };
}
