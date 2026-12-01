import { ConsultationStatus, type Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import event from "./next-move.json" with { type: "json" };

const prefix = "/api/admin/event-registrations";
const idInput = z.object({ id: z.uuid() });
export async function eventAdminRoutes(app: FastifyInstance) {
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
