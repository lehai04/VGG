import Link from "@/i18n/components/LocalizedLink";
import {
  defaultNextMove,
  nextMoveDatesLabel,
  nextMoveScheduleLabel,
  type NextMoveConfig,
} from "../../../../../backend/src/modules/events/next-move-schedule";
import "./next-move-promo.css";

export const nextMoveOpen = (event = defaultNextMove) =>
  event.visibility === "PUBLIC" && event.isOpen && Date.now() <= Date.parse(event.closesAt);
export function NextMovePromo({
  programme,
  active = true,
  config: event = defaultNextMove,
}: {
  programme?: string;
  active?: boolean;
  config?: NextMoveConfig;
}) {
  if (!active || !nextMoveOpen(event)) return null;
  // Only event-listed programmes can be preselected in the event form.
  const isEventProgramme =
    programme &&
    event.sessions.some((session) => session.programs.some(([id]) => id === programme));
  const consultationHref =
    programme && !isEventProgramme
      ? "#consultation"
      : `/admissions/the-next-move${programme ? `?programme=${encodeURIComponent(programme)}` : ""}`;
  return (
    <aside className="vgg-event-promo" aria-label="The Next Move">
      <div className="vgg-event-promo__intro">
        <span className="vgg-event-promo__label">{event.label}</span>
        <strong className="vgg-event-promo__title">{event.name}</strong>
      </div>
      <div className="vgg-event-promo__schedule">
        <div className="vgg-event-promo__dates" aria-label={nextMoveDatesLabel(false, event)}>
          {event.sessions.map((session) => (
            <time key={session.id} dateTime={session.startsAt}>
              <b>{session.day}</b>
              <span>/{session.startsAt.slice(5, 7)}</span>
            </time>
          ))}
          <span className="vgg-event-promo__year">{event.sessions[0]?.startsAt.slice(0, 4)}</span>
        </div>
        <span className="vgg-event-promo__meta">{nextMoveScheduleLabel(false, event)}</span>
      </div>
      <Link className="vgg-event-promo__action" href={consultationHref}>
        {programme ? "Đăng ký tư vấn ngành" : "Đăng ký tham dự"}
        <span aria-hidden="true">↗</span>
      </Link>
    </aside>
  );
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );
export function nextMovePromoHtml(locale: string, event = defaultNextMove) {
  if (event.visibility !== "PUBLIC" || !event.isOpen) return "";
  const english = locale === "en";
  const title = escapeHtml(english ? event.enLabel : event.label);
  const schedule = escapeHtml(nextMoveScheduleLabel(english, event));
  const action = english ? "Register to attend" : "Đăng ký tham dự";
  return `<aside id="the-next-move-promo" class="admissions-event" aria-labelledby="admissions-event-title"><div class="admissions-event__copy"><p class="admissions-event__name">${escapeHtml(event.name)}</p><h3 id="admissions-event-title" class="admissions-event__title">${title}</h3><p class="admissions-event__schedule">${schedule}</p></div><a class="admissions-event__action" href="/${locale === "en" ? "en" : "vi"}/admissions/the-next-move">${action}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" /></svg></a></aside>`;
}
