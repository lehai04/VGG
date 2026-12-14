import { cleanEventHtml } from "./event-html.js";
import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import {
  managedEventInput,
  formDesignInput,
  submissionInput,
  validateAnswers,
} from "./managed-schema.js";

const params = z.object({ id: z.uuid() });
export async function managedEventPublicRoutes(app: FastifyInstance) {
  app.get("/api/public/events", async (request, reply) => {
    const { page, limit } = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(12),
      })
      .parse(request.query);
    const [items, total] = await Promise.all([
      prisma.managedEvent.findMany({
        where: { visibility: "PUBLIC" },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.managedEvent.count({ where: { visibility: "PUBLIC" } }),
    ]);
    return ok(reply, {
      items: items.map((item) => ({
        ...item,
        description: cleanEventHtml(item.description),
        enDescription: cleanEventHtml(item.enDescription),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  });
  app.get("/api/public/events/:id", async (request, reply) => {
    const { id } = params.parse(request.params);
    const item = await prisma.managedEvent.findUnique({ where: { id } });
    return item && item.visibility !== "PRIVATE"
      ? ok(reply, {
          item: {
            ...item,
            description: cleanEventHtml(item.description),
            enDescription: cleanEventHtml(item.enDescription),
          },
        })
      : fail(reply, 404, "Không tìm thấy sự kiện.", "NOT_FOUND");
  });
  app.post(
    "/api/public/events/:id/registrations",
    {
      bodyLimit: 200000,
      config: {
        rateLimit: { max: 5, timeWindow: "10 minutes", hook: "onRequest" },
      },
    },
    async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      const { id } = params.parse(request.params);
      const parsed = submissionInput.safeParse(request.body);
      if (!parsed.success)
        return fail(
          reply,
          422,
          "Vui lòng kiểm tra thông tin đăng ký / Please check your registration.",
          "VALIDATION_ERROR",
        );
      const { requestId, locale, sessionIds, answers } = parsed.data;
      const payloadHash = createHash("sha256")
        .update(
          JSON.stringify({
            eventId: id,
            locale,
            sessionIds: [...sessionIds].sort(),
            answers: Object.fromEntries(
              Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
            ),
          }),
        )
        .digest("hex");
      const previous = await prisma.managedEventSubmission.findUnique({
        where: { requestId },
      });
      if (previous)
        return previous.payloadHash === payloadHash
          ? ok(reply, { id: previous.id })
          : fail(
              reply,
              409,
              "Thông tin đã thay đổi. Vui lòng gửi lại / Please submit again.",
              "CONFLICT",
            );
      const event = await prisma.managedEvent.findUnique({ where: { id } });
      if (!event || event.visibility === "PRIVATE")
        return fail(
          reply,
          404,
          "Không tìm thấy sự kiện / Event not found.",
          "NOT_FOUND",
        );
      const definition = managedEventInput.parse({
        title: event.title,
        enTitle: event.enTitle,
        description: event.description,
        enDescription: event.enDescription,
        sessions: event.sessions,
        registrationEnabled: event.registrationEnabled,
        fields: event.fields,
        formDesign: event.formDesign
          ? formDesignInput.parse(event.formDesign)
          : undefined,
      });
      if (!definition.registrationEnabled || event.isOpen === false)
        return fail(
          reply,
          409,
          "Sự kiện không nhận đăng ký / Registration is disabled.",
          "REGISTRATION_CLOSED",
        );
      if (
        (definition.formDesign?.showSessionSelection !== false &&
          sessionIds.length === 0) ||
        (definition.formDesign?.showSessionSelection === false &&
          sessionIds.length !== 0) ||
        !sessionIds.every((sessionId) =>
          definition.sessions.some(
            (s) =>
              s.id === sessionId &&
              new Date(
                `${s.date}T${s.endTime || s.startTime}:00+07:00`,
              ).getTime() > Date.now(),
          ),
        ) ||
        !validateAnswers(definition.fields, answers)
      ) {
        return fail(
          reply,
          422,
          "Kiểm tra câu trả lời và lịch tổ chức còn mở / Check your answers and available sessions.",
          "VALIDATION_ERROR",
        );
      }
      const saved = await prisma.managedEventSubmission.upsert({
        where: { requestId },
        create: {
          requestId,
          payloadHash,
          eventId: id,
          locale,
          sessionIds: [...sessionIds].sort(),
          answers,
        },
        update: {},
      });
      return saved.payloadHash === payloadHash
        ? ok(reply.code(201), { id: saved.id })
        : fail(
            reply,
            409,
            "Thông tin đã thay đổi / Registration conflict.",
            "CONFLICT",
          );
    },
  );
}
