import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import event from "./next-move.json" with { type: "json" };
import { isNextMoveSessionOpen } from "./next-move-schedule.js";

const programmes = new Set(
  event.sessions.flatMap((session) => session.programs.map(([id]) => id)),
);
export const eventRegistrationInput = z.strictObject({
  requestId: z.uuid(),
  eventId: z.literal(event.id),
  fullName: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .transform((value) => value.replace(/\s+/g, " ")),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .transform((value) => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ().-]+$/)
    .transform((value) => value.replace(/[ ().-]/g, ""))
    .pipe(z.string().regex(/^\+?\d{8,15}$/)),
  isVluAlumnus: z.boolean(),
  programme: z
    .string()
    .refine((value) => value === "chua-xac-dinh" || programmes.has(value)),
  sessionIds: z
    .array(
      z
        .string()
        .refine((value) =>
          event.sessions.some((session) => session.id === value),
        ),
    )
    .min(1)
    .max(3)
    .transform((value) => [...new Set(value)].sort()),
  applicationStage: z
    .enum(["tim-hieu", "chuan-bi-ho-so", "da-dang-ky"])
    .optional(),
  question: z.string().trim().max(500).optional(),
  consent: z.literal(true),
  consentVersion: z.literal(event.consentVersion),
  attribution: z
    .strictObject({
      utm_source: z.string().max(120).optional(),
      utm_medium: z.string().max(120).optional(),
      utm_campaign: z.string().max(120).optional(),
      utm_content: z.string().max(120).optional(),
    })
    .default({}),
  website: z.string().max(0).optional(),
});

export async function eventPublicRoutes(app: FastifyInstance) {
  app.post(
    "/api/public/event-registrations",
    {
      bodyLimit: 16384,
      config: {
        rateLimit: { max: 5, timeWindow: "10 minutes", hook: "onRequest" },
      },
    },
    async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      const parsed = eventRegistrationInput.safeParse(request.body);
      if (!parsed.success)
        return fail(
          reply,
          422,
          "Vui lòng kiểm tra thông tin, ngành và buổi tham dự.",
          "VALIDATION_ERROR",
        );
      const {
        consent: _consent,
        website: _website,
        requestId,
        ...data
      } = parsed.data;
      const payloadHash = createHash("sha256")
        .update(JSON.stringify(data))
        .digest("hex");
      // An acknowledged retry remains valid after the event closes.
      const previous = await prisma.eventRegistration.findUnique({
        where: { requestId },
        select: { id: true, payloadHash: true },
      });
      if (previous)
        return previous.payloadHash === payloadHash
          ? ok(reply, { id: previous.id })
          : fail(
              reply,
              409,
              "Mã gửi đăng ký đã được sử dụng cho thông tin khác.",
              "REQUEST_CONFLICT",
            );
      if (
        Date.now() > Date.parse(event.closesAt) ||
        data.sessionIds.some((id) => !isNextMoveSessionOpen(id, Date.now()))
      )
        return fail(
          reply,
          422,
          "Buổi đã chọn đã kết thúc. Vui lòng chọn buổi còn mở hoặc liên hệ Viện.",
          "SESSION_CLOSED",
        );
      // Upsert handles concurrent retries without creating duplicate registrations.
      const saved = await prisma.eventRegistration.upsert({
        where: { requestId },
        update: {},
        create: { ...data, requestId, payloadHash },
        select: { id: true, payloadHash: true },
      });
      if (saved.payloadHash !== payloadHash)
        return fail(
          reply,
          409,
          "Mã gửi đăng ký đã được sử dụng cho thông tin khác.",
          "REQUEST_CONFLICT",
        );
      return reply
        .code(201)
        .send({
          success: true,
          data: { id: saved.id },
          message: "Viện Sau đại học đã nhận đăng ký của bạn.",
        });
    },
  );
}
