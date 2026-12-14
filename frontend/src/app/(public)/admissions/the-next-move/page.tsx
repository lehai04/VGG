import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { SiteHeader } from "@/shared/components/layout/SiteHeader";
import { SiteFooter } from "@/shared/components/layout/SiteFooter";
import { NextMoveForm } from "@/features/admissions/the-next-move/NextMoveForm";
import { withPageSeo } from "@/lib/page-seo";
import { getNextMoveConfiguration } from "@/features/admissions/the-next-move/data";
import { nextMoveScheduleLabel } from "../../../../../../backend/src/modules/events/next-move-schedule";

export async function generateMetadata() {
  const event = await getNextMoveConfiguration();
  if (event.visibility === "PRIVATE") notFound();
  return withPageSeo({
    title: `${event.name} | ${event.label}`,
    description: `${event.introduction} ${nextMoveScheduleLabel(false, event)}`,
  });
}
async function requestTime() {
  await connection();
  return Date.now();
}

export default async function NextMovePage() {
  const now = await requestTime();
  const event = await getNextMoveConfiguration();
  if (event.visibility === "PRIVATE") notFound();
  return (
    <>
      <SiteHeader compact />
      <Suspense fallback={<p role="status">Đang tải form đăng ký…</p>}>
        <NextMoveForm initialNow={now} event={event} />
      </Suspense>
      <SiteFooter />
    </>
  );
}
