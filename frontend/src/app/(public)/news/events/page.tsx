import { plainText } from "../../../../../../shared/event-form/types";
import Link from "@/i18n/components/LocalizedLink";
import { requestLanguage } from "@/i18n/request-copy";
import { SiteHeader } from "@/shared/components/layout/SiteHeader";
import { SiteFooter } from "@/shared/components/layout/SiteFooter";
import { getEvents } from "@/features/events/data";
import styles from "@/features/events/Events.module.css";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [filters, { locale }] = await Promise.all([searchParams, requestLanguage()]);
  const requested = Number(filters.page || 1);
  const page =
    Number.isSafeInteger(requested) && requested >= 1 && requested <= 100000 ? requested : 1;
  const listing = await getEvents(page);
  return (
    <main className={styles.page} id="main-content">
      <SiteHeader compact />
      <section className={styles.content}>
        <Link href="/news">← {locale === "en" ? "News" : "Tin tức"}</Link>
        <h1>{locale === "en" ? "Events" : "Sự kiện"}</h1>
        <div className={styles.grid}>
          {listing.items.map((event) => (
            <Link key={event.id} className={styles.card} href={`/news/events/${event.id}`}>
              <h2>{locale === "en" ? event.enTitle : event.title}</h2>
              <p>
                {plainText(locale === "en" ? event.enDescription : event.description).slice(0, 200)}
              </p>
              {event.sessions.slice(0, 2).map((s) => (
                <p key={s.id}>
                  {s.date.split("-").reverse().join("/")} · {s.startTime}
                  <br />
                  {locale === "en" ? s.enLocation : s.location}
                </p>
              ))}
            </Link>
          ))}
        </div>
        {!listing.items.length ? (
          <p>{locale === "en" ? "No events available." : "Chưa có sự kiện."}</p>
        ) : null}
        <nav
          className={styles.pagination}
          aria-label={locale === "en" ? "Event pages" : "Phân trang sự kiện"}
        >
          {page > 1 ? (
            <Link href={`/news/events?page=${page - 1}`}>
              {locale === "en" ? "Previous" : "Trang trước"}
            </Link>
          ) : null}
          <span>
            {page} / {Math.max(1, listing.totalPages)}
          </span>
          {page < listing.totalPages ? (
            <Link href={`/news/events?page=${page + 1}`}>
              {locale === "en" ? "Next" : "Trang sau"}
            </Link>
          ) : null}
        </nav>
      </section>
      <SiteFooter />
    </main>
  );
}
