import { knowledgePublicRoutes } from "./modules/knowledge/public.js";
import { englishPublicRoutes } from "./modules/english/public.js";
import { eventPublicRoutes } from "./modules/events/public.js";
import { managedEventPublicRoutes } from "./modules/events/managed-public.js";
import { publicRoutes } from "./modules/public/public.routes.js";
import { consultationAdminRoutes } from "./modules/consultation-admin/admin.routes.js";
import Fastify, { type FastifyError } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { env } from "./config/environment.js";
import { prisma } from "./shared/database/prisma.js";
import { ZodError } from 'zod';

/** Lắp ráp backend: cấu hình HTTP → plugin → endpoint sức khỏe → module nghiệp vụ.
 * Hàm chỉ tạo app; server.ts chịu trách nhiệm listen trên host/port đã cấu hình. */
export async function buildApp() {
  // Default request ceiling: 50 MiB. Small JSON routes retain their own lower limits.
  // Backend is internal-only; frontend/CMS forward the gateway's client address.
  const app = Fastify({
    logger: { redact: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"] },
    trustProxy: ["loopback", "uniquelocal"],
    bodyLimit: 50 * 1024 * 1024,
    routerOptions: { maxParamLength: 300 },
  });
  // Đăng ký plugin trước route để các handler dùng được cookie và cấu hình bảo vệ.
  await app.register(helmet);
  await app.register(cors, { origin: [env.PUBLIC_APP_URL], credentials: true, methods: ["GET", "POST", "PUT", "PATCH", "DELETE"] });
  // global:false không giới hạn mọi route; route cần giới hạn phải cấu hình riêng.
  await app.register(rateLimit, { global: false });

  // /health chỉ xác nhận tiến trình trả lời; /ready mới thử truy vấn PostgreSQL.
  app.get("/health", async () => ({ success: true, data: { status: "ok" }, message: "" }));
  app.get("/ready", async (_request, reply) => {
    try { await prisma.$queryRaw`SELECT 1`; return { success: true, data: { database: "ready" }, message: "" }; }
    catch { return reply.code(503).send({ success: false, message: "Database chưa sẵn sàng.", code: "DATABASE_UNAVAILABLE" }); }
  });

  // Ghi lỗi chi tiết phía server, nhưng lỗi 5xx chỉ trả thông báo chung cho client.
  app.setErrorHandler((error: FastifyError, request, reply) => { if (error instanceof ZodError) return reply.code(400).send({ success: false, message: 'Dữ liệu gửi lên không hợp lệ.', code: 'VALIDATION_ERROR' }); request.log.error(error); const status = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500; reply.code(status).send({ success: false, message: status < 500 ? error.message : "Hệ thống đang bận.", code: "INTERNAL_ERROR" }); });
  await app.register(publicRoutes);
  await app.register(knowledgePublicRoutes);
  await app.register(englishPublicRoutes);
  await app.register(eventPublicRoutes);
  await app.register(managedEventPublicRoutes);
  await app.register(consultationAdminRoutes);
  // Khi app đóng có kiểm soát, giải phóng client database dùng chung.
  app.addHook("onClose", () => prisma.$disconnect());
  return app;
}
