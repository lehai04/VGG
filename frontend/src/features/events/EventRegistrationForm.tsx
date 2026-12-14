"use client";
import { useRef, useState, type FormEvent } from "react";
import type { PublicEvent } from "./data";
import styles from "./Events.module.css";
import { EventFormSurface } from "../../../../shared/event-form/EventFormSurface";
import { getDesign } from "../../../../shared/event-form/types";
import surface from "../../../../shared/event-form/event-form.module.css";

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
  const chooseSessions = getDesign(event).showSessionSelection;
  const t = (vi: string, en: string) => (locale === "en" ? en : vi);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) return;
    const form = new FormData(e.currentTarget);
    const sessionIds = form.getAll("sessionIds").map(String);
    if (chooseSessions && !sessionIds.length) {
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
  const response = success ? (
    <section className={styles.card} role="status">
      <h2>{t("Đăng ký thành công", "Registration received")}</h2>
      <p>
        {t(
          "Thông tin đăng ký tham dự của bạn đã được ghi nhận.",
          "Your event registration has been received.",
        )}
      </p>
    </section>
  ) : event.isOpen === false ||
    (event.registrationEnabled && chooseSessions && !availableSessionIds.length) ? (
    <section className={styles.card}>
      <h2>{t("Đã kết thúc đăng ký", "Registration closed")}</h2>
      <p>
        {t(
          "Bạn có thể liên hệ bộ phận hỗ trợ để biết thêm thông tin.",
          "Please contact the support team for more information.",
        )}
      </p>
    </section>
  ) : undefined;
  return (
    <EventFormSurface
      event={event}
      locale={locale}
      availableSessionIds={availableSessionIds}
      onSubmit={submit}
      busy={busy}
      response={response}
      footer={
        <>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
          <button className={surface.submit} type="submit" disabled={busy}>
            {busy ? t("Đang gửi…", "Submitting…") : t("Gửi đăng ký →", "Submit registration →")}
          </button>
        </>
      }
    />
  );
}
