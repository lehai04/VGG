import { NextRequest, NextResponse } from "next/server";

const maxSize = 11 * 1024 * 1024;

async function forward(request: NextRequest) {
  const backend = process.env.BACKEND_INTERNAL_URL;
  const responseHeaders = { "Cache-Control": "no-store" };
  const expectedOrigin = process.env.PUBLIC_APP_URL
    ? new URL(process.env.PUBLIC_APP_URL).origin
    : request.nextUrl.origin;
  if (request.headers.get("origin") !== expectedOrigin)
    return NextResponse.json(
      { message: "Nguồn yêu cầu không hợp lệ." },
      { status: 403, headers: responseHeaders },
    );
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;"))
    return NextResponse.json(
      { message: "Vui lòng gửi biểu mẫu kèm hồ sơ." },
      { status: 415, headers: responseHeaders },
    );
  if (!backend)
    return NextResponse.json(
      { message: "Chưa cấu hình hệ thống tiếp nhận." },
      { status: 503, headers: responseHeaders },
    );

  let length = 0;
  let tooLarge = Number(request.headers.get("content-length")) > maxSize;
  const sizeError = () =>
    NextResponse.json(
      { message: "Tệp quá lớn. Mỗi tệp tối đa 5 MB." },
      { status: 413, headers: responseHeaders },
    );
  if (tooLarge) return sizeError();
  const body = request.body?.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        length += chunk.byteLength;
        if (length > maxSize) {
          tooLarge = true;
          controller.error(new Error("Request size limit"));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );
  try {
    const upstream = await fetch(`${backend}/api/public/english-registrations`, {
      method: request.method,
      headers: {
        "content-type": request.headers.get("content-type") ?? "",
        "x-forwarded-for": request.headers.get("x-forwarded-for") ?? "",
      },
      body,
      duplex: "half",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    } as RequestInit & { duplex: "half" });
    if (upstream.status === 413) return sizeError();
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    if (tooLarge) return sizeError();
    if (error instanceof Error && error.name === "TimeoutError")
      return NextResponse.json(
        { message: "Hệ thống phản hồi quá lâu. Chưa xác nhận được hồ sơ đã tiếp nhận." },
        { status: 504, headers: responseHeaders },
      );
    return NextResponse.json(
      { message: "Không nhận được phản hồi từ hệ thống tiếp nhận hồ sơ. Vui lòng thử lại sau." },
      { status: 502, headers: responseHeaders },
    );
  }
}

export const POST = forward;
