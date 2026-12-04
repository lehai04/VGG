import Link from "@/i18n/components/LocalizedLink";
import event from "../../../../../backend/src/modules/events/next-move.json";
import "./next-move-promo.css";

export const nextMoveOpen = () => Date.now() <= Date.parse(event.closesAt);
export function NextMovePromo({
  programme,
  active = true,
}: {
  programme?: string;
  active?: boolean;
}) {
  if (!active) return null;
  // Only event-listed programmes can be preselected in the event form.
  const isEventProgramme = programme && event.sessions.some((session) =>
    session.programs.some(([id]) => id === programme),
  );
  const consultationHref = programme && !isEventProgramme
    ? "#consultation"
    : `/admissions/the-next-move${programme ? `?programme=${encodeURIComponent(programme)}` : ""}`;
  return (
    <aside className="vgg-event-promo" aria-label="The Next Move">
      <div className="vgg-event-promo__intro">
        <span className="vgg-event-promo__label">Info Session · Thạc sĩ 2027</span>
        <strong className="vgg-event-promo__title">The Next Move</strong>
      </div>
      <div className="vgg-event-promo__schedule">
        <div className="vgg-event-promo__dates" aria-label="Ngày 06, 13 và 20 tháng 12 năm 2026">
          {["06", "13", "20"].map((day) => (
            <time key={day} dateTime={`2026-12-${day}`}>
              <b>{day}</b>
              <span>/12</span>
            </time>
          ))}
          <span className="vgg-event-promo__year">2026</span>
        </div>
        <span className="vgg-event-promo__meta">Chủ nhật · 13:30–15:00 · Trực tuyến</span>
      </div>
      <Link
        className="vgg-event-promo__action"
        href={consultationHref}
      >
        {programme ? "Đăng ký tư vấn ngành" : "Đăng ký tham dự"}
        <span aria-hidden="true">↗</span>
      </Link>
    </aside>
  );
}

export function nextMovePromoHtml(locale: string) {
  const english = locale === "en";
  const title = english ? "Online admissions counselling for Master's programmes 2027" : "Tư vấn trực tuyến tuyển sinh Thạc sĩ 2027";
  const schedule = english ? "6, 13 & 20 Dec 2026 · Sundays · 13:30–15:00 (Vietnam time) · Online" : "06, 13 & 20/12/2026 · Chủ nhật · 13:30–15:00 · Trực tuyến";
  const action = english ? "Register to attend" : "Đăng ký tham dự";
  return `<aside id="the-next-move-promo" class="admissions-event" aria-labelledby="admissions-event-title"><div class="admissions-event__copy"><p class="admissions-event__name">The Next Move</p><h3 id="admissions-event-title" class="admissions-event__title">${title}</h3><p class="admissions-event__schedule">${schedule}</p></div><a class="admissions-event__action" href="/${locale}/admissions/the-next-move">${action}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" /></svg></a></aside>`;
}
