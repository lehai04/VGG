import { createHash } from "node:crypto";
import multipart from "@fastify/multipart";
import { Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "../../shared/database/prisma.js";
import { fail, ok } from "../../shared/http/response.js";
import { knowledgeAttachmentType } from "../knowledge/attachment-type.js";
import {
  englishFields,
  englishFees,
  maxEnglishFileSize,
  normalizeEnglishValues,
  transferReference,
  validateEnglishValues,
  type EnglishValues,
  type RegistrationKind,
} from "./validation.js";

export async function englishPublicRoutes(app: FastifyInstance) {
  app.addHook("onRequest", async (_request, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  app.setErrorHandler(
    (error: Error & { statusCode?: number; code?: string }, request, reply) => {
      // Multipart errors carry all submitted fields; never serialize them into logs.
      const status =
        error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
      if (status >= 500)
        request.log.error(
          { code: error.code, name: error.name },
          "English registration failed",
        );
      return reply
        .code(status)
        .send({
          success: false,
          code: status === 413 ? "FILE_TOO_LARGE" : "SUBMISSION_ERROR",
          message:
            status === 413
              ? "Tệp quá lớn. Mỗi tệp tối đa 5 MB."
              : status < 500
                ? "Biểu mẫu không hợp lệ. Vui lòng kiểm tra các mục và tệp đính kèm."
                : "Hệ thống đang bận. Bản nháp vẫn được giữ để bạn thử lại.",
        });
    },
  );
  await app.register(multipart, {
    limits: {
      files: 2,
      fields: 14,
      parts: 16,
      fileSize: maxEnglishFileSize,
      fieldSize: 1024,
    },
  });
  app.post(
    "/api/public/english-registrations",
    {
      bodyLimit: 11 * 1024 * 1024,
      config: {
        rateLimit: { max: 8, timeWindow: "10 minutes", hook: "onRequest" },
      },
    },
    async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      if (!request.isMultipart())
        return fail(
          reply,
          415,
          "Vui lòng gửi biểu mẫu kèm ảnh và minh chứng.",
          "MULTIPART_REQUIRED",
        );
      const fields: Record<string, string> = Object.create(null);
      const files: {
        field: string;
        filename: string;
        mediaType: string;
        bytes: Uint8Array<ArrayBuffer>;
      }[] = [];
      const allowed = new Set<string>([
        ...englishFields,
        "requestId",
        "consent",
        "website",
      ]);
      for await (const part of request.parts()) {
        if (part.type === "field") {
          if (
            !allowed.delete(part.fieldname) ||
            part.valueTruncated ||
            typeof part.value !== "string"
          )
            return fail(
              reply,
              400,
              "Trường dữ liệu không hợp lệ.",
              "VALIDATION_ERROR",
            );
          fields[part.fieldname] = part.value;
        } else {
          if (
            !["portrait", "paymentProof"].includes(part.fieldname) ||
            files.some((file) => file.field === part.fieldname)
          )
            return fail(reply, 400, "Tệp đính kèm không hợp lệ.", "FILE_FIELD");
          const bytes = await part.toBuffer();
          const mediaType = knowledgeAttachmentType(bytes);
          let error = "";
          if (
            !bytes.length ||
            bytes.length > maxEnglishFileSize ||
            part.file.truncated
          )
            error = "Tệp phải có dữ liệu và không vượt quá 5 MB.";
          else if (
            !mediaType ||
            (part.fieldname === "portrait" && mediaType === "application/pdf")
          )
            error =
              part.fieldname === "portrait"
                ? "Ảnh thẻ phải là JPG hoặc PNG."
                : "Minh chứng phải là JPG, PNG hoặc PDF.";
          else if (mediaType.startsWith("image/")) {
            try {
              // Decode, not just a filename/signature check. Bounds prevent oversized image bombs.
              await sharp(bytes, {
                limitInputPixels: 40_000_000,
                failOn: "warning",
              })
                .resize(1, 1)
                .raw()
                .toBuffer();
            } catch {
              error =
                "Không đọc được ảnh hoặc ảnh vượt quá 40 megapixel. Vui lòng chọn ảnh khác.";
            }
          }
          if (error)
            return reply
              .code(400)
              .send({
                success: false,
                code: "FILE_TYPE",
                message: error,
                errors: { [part.fieldname]: error },
              });
          files.push({
            field: part.fieldname,
            filename: part.filename
              .replace(/[\u0000-\u001f\u007f/\\]/g, "_")
              .slice(0, 160),
            mediaType: mediaType!,
            bytes: Uint8Array.from(bytes),
          });
        }
      }
      const values = normalizeEnglishValues(
        Object.fromEntries(
          englishFields.map((key) => [key, fields[key] ?? ""]),
        ) as EnglishValues,
      );
      const errors: Record<string, string> = validateEnglishValues(values);
      if (!files.some((file) => file.field === "portrait"))
        errors.portrait = "Vui lòng tải ảnh thẻ chân dung 3×4.";
      if (!files.some((file) => file.field === "paymentProof"))
        errors.paymentProof = "Vui lòng tải minh chứng thanh toán.";
      if (fields.consent !== "yes")
        errors.consent = "Vui lòng xác nhận thông tin đăng ký.";
      if (!z.uuid().safeParse(fields.requestId).success || fields.website)
        return fail(
          reply,
          400,
          "Thông tin gửi hồ sơ không hợp lệ. Vui lòng tải lại trang.",
          "VALIDATION_ERROR",
        );
      if (Object.keys(errors).length)
        return reply
          .code(400)
          .send({
            success: false,
            code: "VALIDATION_ERROR",
            message: "Vui lòng kiểm tra thông tin đã nhập.",
            errors,
          });
      const sortedFiles = files.sort((a, b) => a.field.localeCompare(b.field));
      const hash = createHash("sha256").update(JSON.stringify(values));
      for (const file of sortedFiles)
        hash
          .update(JSON.stringify([file.field, file.filename, file.mediaType]))
          .update(createHash("sha256").update(file.bytes).digest());
      const payloadHash = hash.digest("hex");
      const existing = await prisma.englishRegistration.findUnique({
        where: { requestId: fields.requestId },
        select: { id: true, payloadHash: true },
      });
      if (existing)
        return existing.payloadHash === payloadHash
          ? ok(reply, { id: existing.id })
          : fail(
              reply,
              409,
              "Hồ sơ này đã được tiếp nhận với thông tin khác. Không chuyển khoản thêm. Liên hệ Viện để cập nhật hồ sơ.",
              "REQUEST_CONFLICT",
            );
      const { fullName, citizenId, phone, email, kind, ...details } = values;
      try {
        const item = await prisma.englishRegistration.create({
          data: {
            requestId: fields.requestId,
            payloadHash,
            fullName,
            citizenId,
            phone,
            email: email.toLowerCase(),
            kind,
            amount: englishFees[kind as RegistrationKind],
            reference: transferReference(fullName, citizenId),
            details: {
              ...details,
              consentAt: new Date().toISOString(),
              paymentStatus: "PENDING_REVIEW",
            },
            attachments: { create: sortedFiles },
          },
          select: { id: true },
        });
        return reply
          .code(201)
          .send({
            success: true,
            data: item,
            message: "Đã tiếp nhận hồ sơ. Minh chứng đang chờ đối soát.",
          });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          const saved = await prisma.englishRegistration.findUnique({
            where: { requestId: fields.requestId },
            select: { id: true, payloadHash: true },
          });
          if (saved?.payloadHash === payloadHash)
            return ok(reply, { id: saved.id });
          return fail(
            reply,
            409,
            "Hồ sơ đã được tiếp nhận với thông tin khác. Vui lòng liên hệ Viện.",
            "REQUEST_CONFLICT",
          );
        }
        throw error;
      }
    },
  );
}
