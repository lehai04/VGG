import { notFound } from "next/navigation";
import Link from "@/i18n/components/LocalizedLink";
import { requestLanguage } from "@/i18n/request-copy";
import { SiteHeader } from "@/shared/components/layout/SiteHeader";
import { SiteFooter } from "@/shared/components/layout/SiteFooter";
import { getEvent } from "@/features/events/data";
import { EventRegistrationForm } from "@/features/events/EventRegistrationForm";
import styles from "@/features/events/Events.module.css";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { locale }] = await Promise.all([params, requestLanguage()]);
  const event = await getEvent(id);
  if (!event) notFound();
  const availableSessionIds = event.availableSessionIds;
  return (
    <main className={styles.page} id="main-content">
      <SiteHeader compact />
      <article className={styles.content}>
        <Link href="/news/events">← {locale === "en" ? "All events" : "Tất cả sự kiện"}</Link>
        <EventRegistrationForm
          event={event}
          locale={locale}
          availableSessionIds={availableSessionIds}
        />
      </article>
      <SiteFooter />
    </main>
  );
}
