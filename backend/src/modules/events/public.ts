import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import event from "./next-move.json" with { type: "json" };
import { isNextMoveSessionOpen } from "./next-move-schedule.js";
import { readNextMoveConfiguration } from "./next-move-config.js";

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
  programme: z.string().min(1).max(190),
  sessionIds: z
    .array(z.string().min(1).max(100))
    .min(1)
    .max(30)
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
  app.get(
    "/api/public/events/next-move/configuration",
    async (_request, reply) => {
      reply.header("Cache-Control", "no-store");
      const configuration = await readNextMoveConfiguration();
      if (configuration.item.visibility === "PRIVATE")
        return fail(reply, 404, "Không tìm thấy sự kiện.", "NOT_FOUND");
      return ok(reply, configuration);
    },
  );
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
      const { item: config } = await readNextMoveConfiguration();
      if (config.visibility === "PRIVATE")
        return fail(reply, 404, "Không tìm thấy sự kiện.", "NOT_FOUND");
      if (!config.isOpen)
        return fail(
          reply,
          409,
          "Sự kiện đã đóng đăng ký.",
          "REGISTRATION_CLOSED",
        );
      const programmes = new Set(
        config.sessions.flatMap((s) => s.programs.map(([id]) => id)),
      );
      if (
        (data.programme !== "chua-xac-dinh" &&
          !programmes.has(data.programme)) ||
        data.sessionIds.some((id) => !config.sessions.some((s) => s.id === id))
      )
        return fail(
          reply,
          422,
          "Ngành hoặc buổi tham dự đã thay đổi. Vui lòng tải lại form.",
          "VALIDATION_ERROR",
        );
      if (
        Date.now() > Date.parse(config.closesAt) ||
        data.sessionIds.some(
          (id) => !isNextMoveSessionOpen(id, Date.now(), config),
        )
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
      return reply.code(201).send({
        success: true,
        data: { id: saved.id },
        message: "Viện Sau đại học đã nhận đăng ký của bạn.",
      });
    },
  );
}
