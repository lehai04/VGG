import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";

/** Registered only inside the authenticated, canManageContent CMS scope. */
export async function englishAdminRoutes(app: FastifyInstance) {
  const prefix = "/api/admin/english-registrations";
  app.get(prefix, async (request, reply) => {
    const { page, limit } = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(30),
      })
      .parse(request.query);
    const [items, total] = await Promise.all([
      prisma.englishRegistration.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          fullName: true,
          citizenId: true,
          phone: true,
          email: true,
          kind: true,
          amount: true,
          reference: true,
          details: true,
          createdAt: true,
          attachments: { select: { id: true, field: true, filename: true } },
        },
      }),
      prisma.englishRegistration.count(),
    ]);
    return ok(reply, { items, total, page, limit });
  });
  app.get(`${prefix}/file/:id`, async (request, reply) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const file = await prisma.englishAttachment.findUnique({ where: { id } });
    if (!file) return fail(reply, 404, "Không tìm thấy tệp.", "NOT_FOUND");
    return reply
      .type(file.mediaType)
      .header("X-Content-Type-Options", "nosniff")
      .header(
        "Content-Disposition",
        `attachment; filename*=UTF-8''${encodeURIComponent(file.filename).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
      )
      .send(Buffer.from(file.bytes));
  });
}
