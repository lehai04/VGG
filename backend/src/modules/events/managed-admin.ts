import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import { managedEventInput } from "./managed-schema.js";

const params = z.object({ id: z.uuid() });
export async function managedEventAdminRoutes(app: FastifyInstance) {
  app.get("/api/admin/events", async (request, reply) => {
    const { page, limit, q } = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        q: z.string().trim().max(250).default(""),
      })
      .parse(request.query);
    const where = q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { enTitle: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      prisma.managedEvent.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        include: { _count: { select: { submissions: true } } },
      }),
      prisma.managedEvent.count({ where }),
    ]);
    return ok(reply, {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  });
  app.post(
    "/api/admin/events",
    { bodyLimit: 1024 * 1024 },
    async (request, reply) => {
      const data = managedEventInput.parse(request.body);
      const item = await prisma.managedEvent.create({ data });
      return ok(reply.code(201), { item });
    },
  );
  app.get("/api/admin/events/:id/registrations", async (request, reply) => {
    const { id } = params.parse(request.params);
    const { page, limit } = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
      })
      .parse(request.query);
    const event = await prisma.managedEvent.findUnique({ where: { id } });
    if (!event) return fail(reply, 404, "Không tìm thấy sự kiện.", "NOT_FOUND");
    const [items, total] = await Promise.all([
      prisma.managedEventSubmission.findMany({
        where: { eventId: id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          answers: true,
          sessionIds: true,
          locale: true,
          createdAt: true,
        },
      }),
      prisma.managedEventSubmission.count({ where: { eventId: id } }),
    ]);
    return ok(reply, {
      event,
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  });
  app.patch("/api/admin/events/:id/status", async (request, reply) => {
    const { id } = params.parse(request.params);
    const data = z
      .strictObject({
        isOpen: z.boolean().optional(),
        visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),
      })
      .refine(
        (value) => Object.keys(value).length > 0,
        "Chọn trạng thái cần thay đổi.",
      )
      .parse(request.body);
    const result = await prisma.managedEvent.updateMany({
      where: { id },
      data,
    });
    if (!result.count)
      return fail(reply, 404, "Không tìm thấy sự kiện.", "NOT_FOUND");
    return ok(reply, {
      item: await prisma.managedEvent.findUnique({ where: { id } }),
    });
  });
}
