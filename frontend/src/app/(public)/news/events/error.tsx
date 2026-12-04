"use client";
import { useLocale } from "@/i18n/components/LocaleProvider";
import Link from "@/i18n/components/LocalizedLink";
import styles from "@/features/events/Events.module.css";

export default function EventsError({ reset }: { error: Error; reset: () => void }) {
  const { locale } = useLocale();
  return (
    <section className={styles.page}>
      <div className={styles.content}>
        <h1>{locale === "en" ? "Unable to load events" : "Chưa tải được sự kiện"}</h1>
        <p>{locale === "en" ? "Please try again shortly." : "Vui lòng thử lại sau ít phút."}</p>
        <button className={styles.button} onClick={reset}>
          {locale === "en" ? "Try again" : "Thử lại"}
        </button>
        <p>
          <Link href="/news">{locale === "en" ? "Back to news" : "Về trang Tin tức"}</Link>
        </p>
      </div>
    </section>
  );
}
