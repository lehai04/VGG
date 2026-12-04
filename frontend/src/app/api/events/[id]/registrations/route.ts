import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return NextResponse.json({ message: "Không tìm thấy sự kiện." }, { status: 404 });
  const headers = { "Cache-Control": "no-store" };
  const backend = process.env.BACKEND_INTERNAL_URL;
  if (!backend)
    return NextResponse.json(
      { message: "Chưa cấu hình hệ thống tiếp nhận." },
      { status: 503, headers },
    );
  const origin = process.env.PUBLIC_APP_URL
    ? new URL(process.env.PUBLIC_APP_URL).origin
    : request.nextUrl.origin;
  if (request.headers.get("origin") !== origin)
    return NextResponse.json({ message: "Nguồn yêu cầu không hợp lệ." }, { status: 403, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return NextResponse.json({ message: "Dữ liệu không hợp lệ." }, { status: 415, headers });
  let size = 0;
  if (Number(request.headers.get("content-length")) > 200000)
    return NextResponse.json({ message: "Dữ liệu quá lớn." }, { status: 413, headers });
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  try {
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 200000) {
          await reader.cancel();
          return NextResponse.json({ message: "Dữ liệu quá lớn." }, { status: 413, headers });
        }
        chunks.push(value);
      }
    }
    const response = await fetch(`${backend}/api/public/events/${id}/registrations`, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": request.headers.get("x-forwarded-for") || "",
      },
      body: Buffer.concat(chunks),
    });
    const payload = await response.json();
    const result = NextResponse.json(payload, { status: response.status, headers });
    const retry = response.headers.get("retry-after");
    if (retry) result.headers.set("Retry-After", retry);
    return result;
  } catch {
    return NextResponse.json(
      { message: "Chưa xác nhận được đăng ký. Bạn có thể thử lại với thông tin đang có." },
      { status: 502, headers },
    );
  } finally {
    reader?.releaseLock();
  }
}
