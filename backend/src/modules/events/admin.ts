import { ConsultationStatus, type Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import event from "./next-move.json" with { type: "json" };
import {
  nextMoveConfigInput,
  nextMoveConfigKey,
  readNextMoveConfiguration,
} from "./next-move-config.js";

const prefix = "/api/admin/event-registrations";
const idInput = z.object({ id: z.uuid() });
export async function eventAdminRoutes(app: FastifyInstance) {
  app.get(`${prefix}/configuration`, async (_request, reply) =>
    ok(reply, await readNextMoveConfiguration()),
  );
  app.route({
    method: ["PUT", "PATCH"],
    url: `${prefix}/configuration`,
    handler: async (request, reply) => {
      const payload =
        request.method === "PATCH"
          ? await (async () => {
              const { revision, ...changes } = z
                .strictObject({
                  revision: z.iso.datetime().nullable(),
                  isOpen: z.boolean().optional(),
                  visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),
                })
                .refine(
                  (value) =>
                    value.isOpen !== undefined ||
                    value.visibility !== undefined,
                  "Chọn trạng thái cần thay đổi.",
                )
                .parse(request.body);
              const current = await readNextMoveConfiguration();
              return {
                revision,
                item: nextMoveConfigInput.parse({
                  ...current.item,
                  ...changes,
                }),
              };
            })()
          : z
              .strictObject({
                item: nextMoveConfigInput,
                revision: z.iso.datetime().nullable(),
              })
              .parse(request.body);
      const { item, revision } = payload;
      const value = JSON.parse(JSON.stringify(item)) as Prisma.InputJsonValue;
      if (revision) {
        const result = await prisma.siteContent.updateMany({
          where: { key: nextMoveConfigKey, updatedAt: new Date(revision) },
          data: { value, published: true },
        });
        if (!result.count)
          return fail(
            reply,
            409,
            "Nội dung đã được người khác cập nhật. Tải lại trước khi lưu.",
            "CONFLICT",
          );
      } else {
        await prisma.siteContent.create({
          data: {
            key: nextMoveConfigKey,
            locale: "vi",
            section: "events",
            page: "the-next-move",
            title: item.name,
            value,
            published: true,
          },
        });
      }
      return ok(reply, await readNextMoveConfiguration());
    },
  });
  // Registered under the existing authenticated, content-manager-only CMS scope.
  app.get(prefix, async (request, reply) => {
    const query = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        q: z.string().trim().max(120).default(""),
        programme: z.string().max(190).optional(),
        session: z.string().max(30).optional(),
        status: z.enum(ConsultationStatus).optional(),
        export: z.literal("1").optional(),
      })
      .parse(request.query);
    const where: Prisma.EventRegistrationWhereInput = {
      eventId: event.id,
      ...(query.programme ? { programme: query.programme } : {}),
      ...(query.session ? { sessionIds: { has: query.session } } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: ["fullName", "email", "phone"].map((key) => ({
              [key]: { contains: query.q, mode: "insensitive" },
            })),
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.eventRegistration.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          programme: true,
          sessionIds: true,
          status: true,
          createdAt: true,
          ...(query.export
            ? {
                isVluAlumnus: true,
                applicationStage: true,
                question: true,
                notes: true,
                consentVersion: true,
                consentAt: true,
                attribution: true,
              }
            : {}),
        },
      }),
      prisma.eventRegistration.count({ where }),
    ]);
    return ok(reply, {
      items,
      total,
      page: query.page,
      totalPages: Math.ceil(total / query.limit),
    });
  });
  app.get(`${prefix}/:id`, async (request, reply) => {
    const { id } = idInput.parse(request.params);
    const item = await prisma.eventRegistration.findUnique({ where: { id } });
    if (!item) return fail(reply, 404, "Không tìm thấy đăng ký.", "NOT_FOUND");
    const { payloadHash: _hash, requestId: _requestId, ...detail } = item;
    return ok(reply, { item: detail });
  });
  app.patch(`${prefix}/:id`, async (request, reply) => {
    const { id } = idInput.parse(request.params);
    const data = z
      .strictObject({
        status: z.enum(ConsultationStatus),
        notes: z.string().trim().max(3000),
      })
      .parse(request.body);
    const result = await prisma.eventRegistration.updateMany({
      where: { id },
      data,
    });
    return result.count
      ? ok(reply, {})
      : fail(reply, 404, "Không tìm thấy đăng ký.", "NOT_FOUND");
  });
}
