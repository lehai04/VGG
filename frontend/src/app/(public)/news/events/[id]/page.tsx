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
  const title = locale === "en" ? event.enTitle : event.title;
  const availableSessionIds = event.availableSessionIds;
  return (
    <main className={styles.page} id="main-content">
      <SiteHeader compact />
      <article className={styles.content}>
        <Link href="/news/events">← {locale === "en" ? "All events" : "Tất cả sự kiện"}</Link>
        <h1>{title}</h1>
        <p className={styles.description}>
          {locale === "en" ? event.enDescription : event.description}
        </p>
        <p>{locale === "en" ? "Vietnam time (UTC+7)" : "Giờ Việt Nam (UTC+7)"}</p>
        <div className={styles.sessions}>
          {event.sessions.map((s) => (
            <section className={styles.session} key={s.id}>
              <time dateTime={`${s.date}T${s.startTime}:00+07:00`}>
                {new Date(`${s.date}T00:00:00+07:00`).toLocaleDateString(
                  locale === "en" ? "en-GB" : "vi-VN",
                  { timeZone: "Asia/Ho_Chi_Minh" },
                )}{" "}
                · {s.startTime}
                {s.endTime ? `–${s.endTime}` : ""}
              </time>
              <p>{locale === "en" ? s.enLocation : s.location}</p>
            </section>
          ))}
        </div>
        {event.registrationEnabled ? (
          <EventRegistrationForm
            event={event}
            locale={locale}
            availableSessionIds={availableSessionIds}
          />
        ) : null}
      </article>
      <SiteFooter />
    </main>
  );
}
