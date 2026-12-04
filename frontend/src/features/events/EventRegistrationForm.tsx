"use client";
import { useRef, useState, type FormEvent } from "react";
import type { PublicEvent } from "./data";
import styles from "./Events.module.css";

export function EventRegistrationForm({
  event,
  locale,
  availableSessionIds,
}: {
  event: PublicEvent;
  locale: "vi" | "en";
  availableSessionIds: string[];
}) {
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<{ key: string; id: string } | null>(null);
  const submitting = useRef(false);
  const t = (vi: string, en: string) => (locale === "en" ? en : vi);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) return;
    const form = new FormData(e.currentTarget);
    const sessionIds = form.getAll("sessionIds").map(String);
    if (!sessionIds.length) {
      setError(t("Chọn ít nhất một buổi tham dự.", "Choose at least one session."));
      return;
    }
    const answers: Record<string, string | string[]> = {};
    for (const field of event.fields) {
      const value =
        field.type === "multiple"
          ? form.getAll(field.id).map(String)
          : String(form.get(field.id) ?? "").trim();
      if (field.required && !value.length) {
        setError(t(`Vui lòng trả lời: ${field.label}`, `Please answer: ${field.enLabel}`));
        return;
      }
      answers[field.id] = value;
    }
    const body = {
      locale,
      sessionIds,
      answers,
      consent: true,
      website: String(form.get("website") || ""),
    };
    const key = JSON.stringify(body);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/events/${event.id}/registrations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, requestId: request.current.id }),
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message || t("Không thể đăng ký.", "Unable to register."));
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể gửi. Vui lòng thử lại.", "Unable to submit. Please try again."),
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  if (success)
    return (
      <section className={`${styles.card} ${styles.form}`} role="status">
        <h2>{t("Đăng ký thành công", "Registration received")}</h2>
        <p>
          {t(
            "Thông tin đăng ký tham dự của bạn đã được ghi nhận.",
            "Your event registration has been received.",
          )}
        </p>
      </section>
    );
  if (!availableSessionIds.length)
    return <p>{t("Sự kiện đã kết thúc đăng ký.", "Registration for this event has closed.")}</p>;
  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={submit}>
      <h2>{t("Đăng ký tham dự", "Register to attend")}</h2>
      <p>
        {t(
          "Các mục có dấu * là bắt buộc. Giờ Việt Nam (UTC+7).",
          "Fields marked * are required. Vietnam time (UTC+7).",
        )}
      </p>
      <fieldset disabled={busy}>
        <fieldset>
          <legend>{t("Chọn buổi tham dự *", "Choose sessions *")}</legend>
          {event.sessions
            .filter((s) => availableSessionIds.includes(s.id))
            .map((s) => (
              <label className={styles.check} key={s.id}>
                <input type="checkbox" name="sessionIds" value={s.id} />
                <span>
                  {new Date(`${s.date}T00:00:00+07:00`).toLocaleDateString(
                    locale === "en" ? "en-GB" : "vi-VN",
                    { timeZone: "Asia/Ho_Chi_Minh" },
                  )}{" "}
                  · {s.startTime}
                  {s.endTime ? `–${s.endTime}` : ""} · {locale === "en" ? s.enLocation : s.location}
                </span>
              </label>
            ))}
        </fieldset>
        {event.fields.map((field) => {
          const label = `${locale === "en" ? field.enLabel : field.label}${field.required ? " *" : ""}`;
          if (["single", "multiple"].includes(field.type))
            return (
              <fieldset key={field.id}>
                <legend>{label}</legend>
                {field.options.map((o) => (
                  <label className={styles.check} key={o.id}>
                    <input
                      type={field.type === "multiple" ? "checkbox" : "radio"}
                      name={field.id}
                      value={o.id}
                      required={field.type === "single" && field.required}
                    />
                    <span>{locale === "en" ? o.enLabel : o.label}</span>
                  </label>
                ))}
              </fieldset>
            );
          return (
            <label key={field.id}>
              {label}
              {field.type === "textarea" ? (
                <textarea name={field.id} required={field.required} maxLength={3000} rows={4} />
              ) : field.type === "select" ? (
                <select name={field.id} required={field.required} defaultValue="">
                  <option value="">{t("Chọn đáp án", "Choose an option")}</option>
                  {field.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {locale === "en" ? o.enLabel : o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name={field.id}
                  type={field.type}
                  required={field.required}
                  maxLength={field.type === "tel" ? 30 : 3000}
                  step={field.type === "number" ? "any" : undefined}
                />
              )}
            </label>
          );
        })}
        <label className={styles.check}>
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
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <button className={styles.button} type="submit" disabled={busy}>
          {busy ? t("Đang gửi…", "Submitting…") : t("Đăng ký", "Register")}
        </button>
      </fieldset>
    </form>
  );
}
