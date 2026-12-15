import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import sharp from "sharp";

const exportSelect = {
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
  attachments: {
    select: { id: true, field: true, filename: true, mediaType: true },
  },
} as const;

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
        select: exportSelect,
      }),
      prisma.englishRegistration.count(),
    ]);
    return ok(reply, {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  });
  app.post(`${prefix}/export`, async (request, reply) => {
    const { ids } = z
      .strictObject({ ids: z.array(z.uuid()).min(1).max(100) })
      .parse(request.body);
    const uniqueIds = [...new Set(ids)];
    const items = await prisma.englishRegistration.findMany({
      where: { id: { in: uniqueIds } },
      select: exportSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    if (items.length !== uniqueIds.length)
      return fail(
        reply,
        409,
        "Danh sách hồ sơ đã thay đổi. Vui lòng tải lại và xuất lại để không thiếu thông tin.",
        "EXPORT_CHANGED",
      );
    return ok(reply, { items });
  });
  app.get(`${prefix}/file/:id`, async (request, reply) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const { preview } = z
      .object({ preview: z.literal("1").optional() })
      .parse(request.query);
    const file = await prisma.englishAttachment.findUnique({ where: { id } });
    if (!file) return fail(reply, 404, "Không tìm thấy tệp.", "NOT_FOUND");
    if (preview) {
      if (!["image/png", "image/jpeg"].includes(file.mediaType))
        return fail(
          reply,
          415,
          "Tệp này không phải ảnh. Vui lòng tải bản gốc để xem.",
          "NOT_IMAGE",
        );
      const { data, info } = await sharp(Buffer.from(file.bytes), {
        limitInputPixels: 40_000_000,
      })
        .rotate()
        .resize({
          width: 210,
          height: 180,
          fit: "inside",
          withoutEnlargement: true,
        })
        .png()
        .toBuffer({ resolveWithObject: true });
      return reply
        .type("image/png")
        .header("X-Content-Type-Options", "nosniff")
        .header("Content-Disposition", "inline; filename=preview.png")
        .header("X-Image-Width", info.width)
        .header("X-Image-Height", info.height)
        .send(data);
    }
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
