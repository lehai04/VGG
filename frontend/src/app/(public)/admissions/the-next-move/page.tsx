import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/shared/components/layout/SiteHeader";
import { SiteFooter } from "@/shared/components/layout/SiteFooter";
import { NextMoveForm } from "@/features/admissions/the-next-move/NextMoveForm";
import { withPageSeo } from "@/lib/page-seo";

export async function generateMetadata() {
  return withPageSeo({
    title: "The Next Move | Info Session Thạc sĩ Đợt 1/2027",
    description:
      "Đăng ký tư vấn Thạc sĩ Đợt 1/2027: ngày 13 và 20/12/2026 lúc 13:30–15:00, ngày 18/12/2026 lúc 19:30–21:00 (giờ Việt Nam) cùng Viện Sau đại học Văn Lang.",
  });
}
async function requestTime() {
  await connection();
  return Date.now();
}

export default async function NextMovePage() {
  const now = await requestTime();
  return (
    <>
      <SiteHeader compact />
      <Suspense fallback={<p role="status">Đang tải form đăng ký…</p>}>
        <NextMoveForm initialNow={now} />
      </Suspense>
      <SiteFooter />
    </>
  );
}
