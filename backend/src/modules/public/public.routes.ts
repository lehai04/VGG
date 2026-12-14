import type { NewsPost } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { createVisitLimit } from "./visit-limit.js";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import { mediaBucket, mediaStorage } from "../../shared/storage/minio.js";
type PublicPageDefinition = { id: string; defaults: Record<string, unknown> };
const slug = z.string().trim().min(2).max(190).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const newsCategory = z.enum(["ADMISSIONS", "VAN_LANG_UNIVERSITY", "UNIVERSITY_EVENT", "VAN_LANG_LIFE", "INTERNATIONAL_COOPERATION", "RESEARCH_PROJECT", "RESEARCH_PUBLICATION"]);
const resourceType = z.enum(["DIRECTIVE_DOCUMENT", "EXECUTION_DOCUMENT", "BROCHURE", "PDF_DOCUMENT"]);
const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(9).max(30),
  email: z.email().max(190),
  programme: z.string().trim().max(190).optional(),
  interestedField: z.string().trim().max(190).optional(),
  preferredDate: z.string().date().optional(),
  preferredTime: z.string().max(50).optional(),
  consultationMethod: z.string().max(50).optional(),
  message: z.string().max(3000).optional(),
  sourcePage: z.string().max(500).optional(),
  sourceComponent: z.string().max(120).optional(),
  website: z.string().max(0).optional(),
  consent: z.union([z.literal("yes"), z.literal(true)]),
});


function localizedNews(row: NewsPost, locale: "vi" | "en") {
  const { enTitle, enExcerpt, enContent, ...post } = row;
  if (locale !== "en" || post.locale !== "vi" || !enTitle || !enContent) return post;
  return {
    ...post,
    locale: "en",
    title: enTitle,
    excerpt: enExcerpt,
    content: enContent,
    metaTitle: enTitle,
    metaDescription: enExcerpt,
    ogTitle: enTitle,
    ogDescription: enExcerpt,
    canonicalUrl: null,
    customJsonLd: null,
  };
}

export async function publicRoutes(app: FastifyInstance) {
  app.get("/api/public/media/*", async (request, reply) => {
    const key = (request.params as { "*": string })["*"] ?? "";
    if (!key || key.includes("..") || key.startsWith("/")) return fail(reply, 400, "Đường dẫn file không hợp lệ.", "INVALID_MEDIA_PATH");
    if (!mediaStorage) return fail(reply, 503, "Kho media chưa được cấu hình.", "MEDIA_STORAGE_UNAVAILABLE");
    try {
      const stat = await mediaStorage.statObject(mediaBucket, key);
      const stream = await mediaStorage.getObject(mediaBucket, key);
      const type = String(stat.metaData["content-type"] ?? "application/octet-stream");
      reply.header("Content-Type", type);
      if (!/^(application\/pdf|image\/(png|jpeg|webp|avif|gif))(;|$)/i.test(type)) {
        reply.header("Content-Disposition", "attachment");
        reply.header("Content-Security-Policy", "sandbox; default-src 'none'");
      }
      reply.header("Content-Length", stat.size);
      reply.header("Cache-Control", String(stat.metaData["cache-control"] ?? "public, max-age=300"));
      return reply.send(stream);
    } catch {
      return fail(reply, 404, "Không tìm thấy file.", "MEDIA_NOT_FOUND");
    }
  });
  app.get("/api/public/news", async (request, reply) => {
    const query = z.object({ featured: z.enum(["true"]).optional(), category: newsCategory.optional(), q: z.string().trim().max(100).optional(), locale: z.enum(["vi", "en"]).default("vi"), limit: z.coerce.number().int().min(1).max(100).default(30), page: z.coerce.number().int().min(1).default(1) }).parse(request.query);
    const search = query.q ? { contains: query.q, mode: "insensitive" as const } : undefined;
    const where = {
      status: "PUBLISHED" as const,
      ...(query.featured ? { isFeatured: true } : {}),
      locale: query.locale === "en" ? { in: ["vi", "en"] } : "vi",
      ...(query.category ? { category: query.category } : {}),
      ...(search ? { OR: [
        { title: search },
        { excerpt: search },
        ...(query.locale === "en" ? [{ enTitle: search }, { enExcerpt: search }] : []),
      ] } : {}),
    };
    const [posts, total] = await Promise.all([
      prisma.newsPost.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (query.page - 1) * query.limit, take: query.limit }),
      prisma.newsPost.count({ where }),
    ]);
    return ok(reply, { posts: posts.map((post) => localizedNews(post, query.locale)), pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } });
  });
  app.get("/api/public/news/:slug", async (request, reply) => {
    const params = z.object({ slug }).parse(request.params);
    const { locale } = z.object({ locale: z.enum(["vi", "en"]).default("vi") }).parse(request.query);
    const post = await prisma.newsPost.findFirst({ where: { slug: params.slug, status: "PUBLISHED" } });
    if (!post) return fail(reply, 404, "Không tìm thấy bài viết.", "NEWS_NOT_FOUND");
    return ok(reply, { post: localizedNews(post, locale) });
  });
  app.get("/api/public/resources", async (_request, reply) => {
    const [resources, categories] = await Promise.all([
      prisma.resourceFile.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, include: { category: true } }),
      prisma.resourceCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, enName: true } }),
    ]);
    reply.header("Cache-Control", "no-store");
    return ok(reply, { resources, categories, resourceTypes: resourceType.options });
  });
  app.get("/api/public/site-content", async (request, reply) => { const query = z.object({ locale: z.enum(["vi", "en"]).default("vi") }).parse(request.query); reply.header('Cache-Control', 'no-store'); return ok(reply, { contents: await prisma.siteContent.findMany({ where: { locale: query.locale, published: true, key: { not: "event.next-move.configuration" } } }) }); });
  app.post("/api/public/visits", {
    bodyLimit: 4096,
    // onRequest rejects excess traffic before parsing or writing to the database.
    // Shared networks may count distinct user agents independently.
    // Ignore visitorId and page path so neither can bypass the hourly quota.
    onRequest: createVisitLimit(),
  }, async (request, reply) => {
    const input = z.object({ path: z.string().min(1).max(500).startsWith("/"), locale: z.string().max(5).optional(), visitorId: z.string().max(100).optional() }).parse(request.body);
    await prisma.pageVisit.create({ data: input });
    return reply.code(201).send({ success: true, data: {}, message: "" });
  });

  app.post(
    "/api/public/consultations",
    { bodyLimit: 16384, config: { rateLimit: { max: 5, timeWindow: "10 minutes", hook: "onRequest" } } },
    async (request, reply) => {
      const parsed = createSchema.safeParse(request.body);
      if (!parsed.success)
        return fail(
          reply,
          400,
          parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ.",
          "VALIDATION_ERROR",
        );
      const input = parsed.data;
      const consultation = await prisma.consultation.create({
        data: {
          fullName: input.name,
          phone: input.phone,
          email: input.email.toLowerCase(),
          programme: input.programme,
          interestedField: input.interestedField,
          preferredDate: input.preferredDate
            ? new Date(input.preferredDate)
            : null,
          preferredTime: input.preferredTime,
          consultationMethod: input.consultationMethod,
          message: input.message,
          sourcePage: input.sourcePage,
          sourceComponent: input.sourceComponent,
          history: {
            create: {
              action: "created",
              metadata: {
                sourcePage: input.sourcePage || null,
                sourceComponent: input.sourceComponent || null,
              },
            },
          },
        },
      });
      return reply.code(201).send({
        success: true,
        data: { id: consultation.id },
        message: "Cảm ơn bạn. Đội ngũ VGG sẽ liên hệ trong thời gian sớm nhất.",
      });
    },
  );

  app.get("/api/public/website/programmes", async (_request, reply) => {
    const rows = await prisma.siteContent.findMany({
      where: { section: "content-programme", published: true },
    });
    const states = await prisma.siteContent.findMany({ where: { section: "content-programme-state" } });
    const hiddenIds = states.filter((row) => ["hidden", "archived"].includes((row.value as { status?: string }).status ?? "")).map((row) => row.key.slice("content.programme-state.programme:".length));
    return ok(reply, {
      hiddenIds,
      programmes: rows.filter((row) => !hiddenIds.includes((row.value as unknown as PublicPageDefinition).id.slice(10))).map(
        (row) => (row.value as unknown as PublicPageDefinition).defaults,
      ),
    });
  });
}
