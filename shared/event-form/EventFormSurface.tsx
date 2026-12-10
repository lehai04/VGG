"use client";
import {
  useId,
  type CSSProperties,
  type FormEventHandler,
  type ReactNode,
} from "react";
import Image from "next/image";
import { getDesign, type EventDefinition, type FormField } from "./types";
import styles from "./event-form.module.css";

// HTML comes from the allowlisted CMS editor and the backend's cleanEventHtml sanitizer.
function Rich({
  html,
  fallback,
  className,
}: {
  html?: string;
  fallback?: string;
  className?: string;
}) {
  return html ? (
    <div
      className={`${styles.rich} ${className || ""}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <div className={`${styles.rich} ${className || ""}`}>{fallback}</div>
  );
}
function Question({
  field,
  locale,
}: {
  field: FormField;
  locale: "vi" | "en";
}) {
  const id = useId();
  const label = locale === "en" ? field.enLabel : field.label;
  const labelHtml = locale === "en" ? field.enLabelHtml : field.labelHtml;
  const options = field.options;
  const title = (
    <>
      <Rich html={labelHtml} fallback={label} />
      {field.required ? (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      ) : null}
    </>
  );
  if (["single", "multiple", "rating"].includes(field.type))
    return (
      <fieldset
        className={`${styles.question} ${field.width === "half" ? styles.half : ""}`}
      >
        <legend>{title}</legend>
        <div
          className={field.type === "rating" ? styles.rating : styles.choices}
        >
          {(field.type === "rating"
            ? [1, 2, 3, 4, 5].map((n) => ({
                id: String(n),
                label: String(n),
                enLabel: String(n),
              }))
            : options
          ).map((option) => (
            <label className={styles.choice} key={option.id}>
              <input
                type={field.type === "multiple" ? "checkbox" : "radio"}
                name={field.id}
                value={option.id}
                required={field.type !== "multiple" && field.required}
              />
              <span>{locale === "en" ? option.enLabel : option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  return (
    <div
      className={`${styles.question} ${field.width === "half" ? styles.half : ""}`}
    >
      <label className={styles.questionLabel} htmlFor={id}>
        {title}
      </label>
      {field.type === "textarea" ? (
        <textarea
          id={id}
          name={field.id}
          required={field.required}
          maxLength={3000}
          rows={4}
        />
      ) : field.type === "select" ? (
        <select
          id={id}
          name={field.id}
          required={field.required}
          defaultValue=""
        >
          <option value="">
            {locale === "en" ? "Choose an option" : "Chọn đáp án"}
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {locale === "en" ? o.enLabel : o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={field.id}
          type={field.type}
          required={field.required}
          maxLength={field.type === "tel" ? 30 : 3000}
          step={field.type === "number" ? "any" : undefined}
        />
      )}
    </div>
  );
}

export function EventFormSurface({
  event,
  locale,
  availableSessionIds,
  onSubmit,
  busy = false,
  footer,
  preview = false,
  response,
}: {
  event: EventDefinition;
  locale: "vi" | "en";
  availableSessionIds: string[];
  onSubmit?: FormEventHandler<HTMLFormElement>;
  busy?: boolean;
  footer?: ReactNode;
  preview?: boolean;
  response?: ReactNode;
}) {
  const design = getDesign(event);
  const t = (vi: string, en: string) => (locale === "en" ? en : vi);
  const sections = design.sections.length
    ? design.sections
    : [
        {
          id: "default",
          title: "Thông tin đăng ký",
          enTitle: "Registration details",
          descriptionHtml: "",
          enDescriptionHtml: "",
          showSessions: true,
        },
      ];
  const title =
    t(event.title, event.enTitle) ||
    t("Sự kiện chưa đặt tên", "Untitled event");
  const sessionChoices = (
    <fieldset className={styles.sessionChoices}>
      <legend>
        {t("Chọn buổi tham dự", "Choose sessions")}{" "}
        <span className={styles.required}>*</span>
      </legend>
      <p className={styles.help}>
        {t(
          "Chọn ít nhất một buổi. Giờ Việt Nam (UTC+7).",
          "Choose at least one session. Vietnam time (UTC+7).",
        )}
      </p>
      <div className={styles.sessionGrid}>
        {event.sessions.map((s) => (
          <label
            key={s.id}
            className={`${styles.sessionChoice} ${!availableSessionIds.includes(s.id) ? styles.closed : ""}`}
          >
            <input
              type="checkbox"
              name="sessionIds"
              value={s.id}
              disabled={!availableSessionIds.includes(s.id)}
            />
            <span>
              <strong>
                {s.date
                  ? s.date.split("-").reverse().join("/")
                  : t("Chưa chọn ngày", "Date not set")}
              </strong>
              <small>
                {s.startTime || "--:--"}
                {s.endTime ? `–${s.endTime}` : ""}
              </small>
              {(locale === "en" ? s.enTitle : s.title) ? (
                <b>{locale === "en" ? s.enTitle : s.title}</b>
              ) : null}
              <small>
                {locale === "en" ? s.enLocation : s.location}
                {!availableSessionIds.includes(s.id)
                  ? t(" · Đã kết thúc", " · Closed")
                  : ""}
              </small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div
      className={`${styles.surface} cms-rich-content`}
      data-theme={design.theme}
      style={{ "--event-accent": design.accentColor } as CSSProperties}
    >
      <div className={styles.eventHeading}>
        <p>{t("SỰ KIỆN · ĐĂNG KÝ THAM DỰ", "EVENT · REGISTRATION")}</p>
        <h1>{title}</h1>
      </div>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <section className={styles.card}>
            <Rich
              html={t(event.description, event.enDescription)}
              fallback={t(
                "Thêm nội dung mô tả sự kiện…",
                "Add an event description…",
              )}
            />
          </section>
          {t(design.scheduleHtml, design.enScheduleHtml) ||
          (design.showSessionSelection && event.sessions.length) ? (
            <section className={styles.card}>
              <h2>{t(design.scheduleTitle, design.enScheduleTitle)}</h2>
              {t(design.scheduleHtml, design.enScheduleHtml) ? (
                <Rich html={t(design.scheduleHtml, design.enScheduleHtml)} />
              ) : (
                <div className={styles.schedule}>
                  {event.sessions.map((s) => (
                    <article key={s.id}>
                      <time dateTime={s.date || undefined}>
                        {s.date
                          ? s.date.split("-").reverse().join("/")
                          : t("Ngày tổ chức", "Event date")}{" "}
                        {s.startTime
                          ? `· ${s.startTime}${s.endTime ? `–${s.endTime}` : ""}`
                          : ""}
                      </time>
                      {t(s.title || "", s.enTitle || "") ? (
                        <h3>{t(s.title || "", s.enTitle || "")}</h3>
                      ) : null}
                      <Rich
                        html={t(s.summaryHtml || "", s.enSummaryHtml || "")}
                      />
                      <p>{t(s.location, s.enLocation)}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}
          {design.support.phone ||
          design.support.email ||
          design.support.bodyHtml ||
          design.support.enBodyHtml ? (
            <section className={styles.card}>
              <h2>{t(design.support.title, design.support.enTitle)}</h2>
              <Rich
                html={t(design.support.bodyHtml, design.support.enBodyHtml)}
              />
              {design.support.phone ? (
                <a
                  className={styles.contact}
                  href={`tel:${design.support.phone.replace(/[^+0-9]/g, "")}`}
                >
                  {design.support.phone}
                </a>
              ) : null}
              {design.support.email ? (
                <a
                  className={styles.contact}
                  href={`mailto:${design.support.email}`}
                >
                  {design.support.email}
                </a>
              ) : null}
            </section>
          ) : null}
          {design.support.imageUrl ? (
            <figure className={`${styles.card} ${styles.photo}`}>
              <Image
                src={design.support.imageUrl}
                alt={t(design.support.imageAlt, design.support.enImageAlt)}
                width={700}
                height={467}
                unoptimized
              />
              {t(design.support.imageAlt, design.support.enImageAlt) ? (
                <figcaption>
                  {t(design.support.imageAlt, design.support.enImageAlt)}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </aside>
        <div className={styles.formColumn}>
          {response ||
            (event.registrationEnabled ? (
              <form
                className={styles.form}
                onSubmit={onSubmit || ((e) => e.preventDefault())}
                aria-busy={busy}
              >
                <header className={`${styles.card} ${styles.formHeading}`}>
                  <Rich
                    className={styles.formTitle}
                    html={t(design.titleHtml, design.enTitleHtml)}
                    fallback={t("Đăng ký tham dự", "Register to attend")}
                  />
                  <Rich
                    html={t(design.introductionHtml, design.enIntroductionHtml)}
                  />
                  <p className={styles.help}>
                    {t(
                      "Các trường có dấu * là bắt buộc.",
                      "Fields marked * are required.",
                    )}
                  </p>
                  {preview ? (
                    <p className={styles.previewNote}>
                      {t(
                        "Bản xem trước · Câu trả lời sẽ không được gửi",
                        "Preview · Answers will not be submitted",
                      )}
                    </p>
                  ) : null}
                </header>
                <fieldset className={styles.formBody} disabled={busy}>
                  {design.showSessionSelection &&
                  !sections.some((s) => s.showSessions) ? (
                    <section className={styles.card}>{sessionChoices}</section>
                  ) : null}
                  {sections.map((section, index) => (
                    <section className={styles.card} key={section.id}>
                      <div className={styles.sectionHeading}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <h2>
                          <Rich
                            html={t(
                              section.titleHtml || "",
                              section.enTitleHtml || "",
                            )}
                            fallback={t(section.title, section.enTitle)}
                          />
                        </h2>
                      </div>
                      <Rich
                        html={t(
                          section.descriptionHtml,
                          section.enDescriptionHtml,
                        )}
                      />
                      <div className={styles.questions}>
                        {event.fields
                          .filter(
                            (f) =>
                              !design.sections.length ||
                              f.sectionId === section.id,
                          )
                          .map((field) => (
                            <Question
                              key={field.id}
                              field={field}
                              locale={locale}
                            />
                          ))}
                      </div>
                      {design.showSessionSelection && section.showSessions
                        ? sessionChoices
                        : null}
                    </section>
                  ))}
                  <section className={styles.card}>
                    <label className={styles.consent}>
                      <input type="checkbox" name="consent" required />
                      <span>
                        {t(
                          "Tôi đồng ý để Viện Sau đại học sử dụng thông tin trên để tổ chức và liên hệ về sự kiện này.",
                          "I agree to the Institute of Postgraduate Education using this information to organize and contact me about this event.",
                        )}
                      </span>
                    </label>
                    <div className={styles.honeypot} aria-hidden="true">
                      <label>
                        Website
                        <input
                          name="website"
                          tabIndex={-1}
                          autoComplete="off"
                        />
                      </label>
                    </div>
                    {footer || (
                      <button type="submit" className={styles.submit}>
                        {t("Gửi đăng ký →", "Submit registration →")}
                      </button>
                    )}
                  </section>
                </fieldset>
              </form>
            ) : (
              <section className={styles.card}>
                {t(
                  "Sự kiện không yêu cầu đăng ký.",
                  "Registration is not required for this event.",
                )}
              </section>
            ))}
        </div>
      </div>
    </div>
  );
}
