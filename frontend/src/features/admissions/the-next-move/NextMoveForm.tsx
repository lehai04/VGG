"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "@/i18n/components/LocalizedLink";
import { useLocale } from "@/i18n/components/LocaleProvider";
import { useWebsiteCopy } from "@/i18n/components/WebsiteCopy";
import {
  isNextMoveSessionOpen,
  nextMoveDatesLabel,
  nextMoveScheduleLabel,
  type NextMoveConfig,
} from "../../../../../backend/src/modules/events/next-move-schedule";
import styles from "../KnowledgeRegistration.module.css";
import own from "./next-move.module.css";
import { nextMoveDisplaySchedule } from "./schedule-history";

const consentText =
  "Tôi đồng ý để Viện Sau đại học Văn Lang sử dụng thông tin tôi cung cấp để tiếp nhận đăng ký, gửi thông tin tham dự và tư vấn về kỳ tuyển sinh này.";

export function NextMoveForm({ initialNow, event }: { initialNow: number; event: NextMoveConfig }) {
  const displaySchedule = nextMoveDisplaySchedule(event);
  const programmes = event.sessions.flatMap((session) => session.programs);
  const sessionOpen = (id: string, now: number) => isNextMoveSessionOpen(id, now, event);
  const { locale } = useLocale();
  const english = locale === "en";
  const t = useWebsiteCopy();
  const params = useSearchParams();
  const initialProgramme = params.get("programme") ?? "";
  const [programme, setProgramme] = useState(
    programmes.some(([id]) => id === initialProgramme) ? initialProgramme : "",
  );
  const [sessions, setSessions] = useState<string[]>([]);
  const [now, setNow] = useState(initialNow);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const sending = useRef(false);
  const lastRequest = useRef({ body: "", id: "" });
  const status = useRef<HTMLDivElement>(null);
  const sessionError = useRef<HTMLFieldSetElement>(null);
  const suggested = event.sessions.find((session) =>
    session.programs.some(([id]) => id === programme),
  );
  const closed = !event.isOpen || now > Date.parse(event.closesAt);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (error || success) status.current?.focus();
  }, [error, success]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current || closed) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setError("");
    const chosen = sessions.filter((id) => sessionOpen(id, Date.now()));
    if (!chosen.length) {
      setError("Vui lòng chọn ít nhất một buổi còn mở.");
      sessionError.current?.focus();
      return;
    }
    if (data.get("website")) return;
    const attribution: Record<string, string> = {};
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
      const value = params.get(key)?.trim().slice(0, 120);
      if (value) attribution[key] = value;
    }
    const body = JSON.stringify({
      eventId: event.id,
      fullName: String(data.get("fullName")).trim(),
      phone: String(data.get("phone")).trim(),
      email: String(data.get("email")).trim(),
      isVluAlumnus: data.get("isVluAlumnus") === "yes",
      programme,
      sessionIds: chosen,
      ...(data.get("applicationStage") ? { applicationStage: data.get("applicationStage") } : {}),
      ...(String(data.get("question") ?? "").trim()
        ? { question: String(data.get("question")).trim() }
        : {}),
      consent: data.get("consent") === "on",
      consentVersion: event.consentVersion,
      attribution,
    });
    if (lastRequest.current.body !== body) lastRequest.current = { body, id: crypto.randomUUID() };
    sending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/event-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...JSON.parse(body), requestId: lastRequest.current.id }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true)
        throw new Error(
          response.status === 429
            ? "Bạn đã gửi nhiều lần. Vui lòng chờ vài phút rồi thử lại."
            : result.message || "Chưa thể gửi đăng ký.",
        );
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error && err.name !== "TimeoutError"
          ? err.message
          : "Chưa xác nhận được đăng ký. Vui lòng thử lại; thông tin của bạn vẫn được giữ trên form.",
      );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <main id="main-content" className={`${styles.page} ${own.page}`}>
      <div className={styles.container}>
        <Link className={styles.back} href="/admissions">
          ← Thông tin tuyển sinh
        </Link>
        <section className={`${styles.hero} ${own.hero}`}>
          <div>
            <p>{english ? event.enLabel : event.label}</p>
            <h1>{event.name}</h1>
            <p className={own.intro}>{english ? event.enIntroduction : event.introduction}</p>
            <a className={styles.refresh} href="#dang-ky">
              Đăng ký tham dự ↓
            </a>
          </div>
          <Image
            src="/images/the-next-move/campus.webp"
            alt="Cơ sở chính Trường Đại học Văn Lang"
            width={1280}
            height={640}
            priority
            sizes="(max-width: 700px) 90vw, 45vw"
          />
        </section>
        <div className={own.facts}>
          <span>
            <strong>{nextMoveDatesLabel(english, displaySchedule)}</strong>
          </span>
          <span>{nextMoveScheduleLabel(english, displaySchedule)}</span>
        </div>
        <div className={own.layout}>
          <aside className={own.sidebar} aria-label="Lịch tư vấn và hỗ trợ">
            <section className={styles.support} data-motion="off">
              <h2>{english ? "Counselling schedule" : "Lịch tư vấn"}</h2>
              {displaySchedule.sessions.map((session) => (
                <article key={session.id} className={own.session}>
                  <time dateTime={session.startsAt}>
                    {session.startsAt.slice(0, 10).split("-").reverse().join("/")} · {session.time}
                  </time>
                  {now > Date.parse(session.endsAt) ? <span className={own.completed}>{english ? "Completed" : "Đã diễn ra"}</span> : null}
                  <h3>{english ? session.enTitle : session.title}</h3>
                  <ul className={own.programmeList}>
                    {(english ? session.enSummary : session.summary)
                      .split(/[,;\n]+/)
                      .map((name) => name.trim().replace(/\.$/, ""))
                      .filter(Boolean)
                      .map((name, index) => <li key={`${index}-${name}`}>{name}</li>)}
                  </ul>
                </article>
              ))}
            </section>
            <figure className={styles.support}>
              <Image
                src="/images/the-next-move/community.webp"
                alt="Lễ khai giảng Sau đại học Văn Lang 2026"
                width={700}
                height={467}
                sizes="(max-width: 800px) 90vw, 30vw"
              />
              <figcaption>Lễ Khai giảng Sau đại học 2026</figcaption>
            </figure>
            <section className={styles.support}>
              <h2>Cần hỗ trợ?</h2>
              {event.supportPhone ? (
                <a href={`tel:${event.supportPhone.replace(/[ ().-]/g, "")}`}>
                  {event.supportPhone}
                </a>
              ) : null}
              {event.supportEmail ? (
                <a href={`mailto:${event.supportEmail}`}>{event.supportEmail}</a>
              ) : null}
            </section>
          </aside>
          <div id="dang-ky" className={own.formArea}>
            {success ? (
              <div ref={status} tabIndex={-1} role="status" className={styles.success}>
                <h2>Đã nhận đăng ký</h2>
                <p>
                  Viện Sau đại học đã nhận đăng ký của bạn. Bạn theo dõi email để nhận thông tin
                  tham dự.
                </p>
                <Link href="/programmes" className={styles.back}>
                  Khám phá chương trình đào tạo →
                </Link>
              </div>
            ) : closed ? (
              <section className={styles.support}>
                <h2>Đã kết thúc đăng ký</h2>
                <p>
                  Sự kiện đã kết thúc đăng ký. Bạn có thể liên hệ Viện để được tư vấn kỳ tuyển sinh
                  tiếp theo.
                </p>
              </section>
            ) : (
              <form className={styles.form} onSubmit={submit} aria-busy={busy}>
                <div className={styles.card}>
                  <h2>Đăng ký tham dự</h2>
                  <p className={styles.hint}>
                    Các trường có dấu * là bắt buộc. Bạn có thể chọn nhiều buổi.
                  </p>
                </div>
                <fieldset className={styles.card} disabled={busy}>
                  <legend>01 · Thông tin liên hệ</legend>
                  <label className={styles.field}>
                    Họ và tên *
                    <input
                      name="fullName"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                    />
                  </label>
                  <div className={styles.two}>
                    <label className={styles.field}>
                      Số điện thoại *
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        pattern="\+?[0-9 ().\-]{8,26}"
                        maxLength={26}
                      />
                    </label>
                    <label className={styles.field}>
                      Email *
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                      />
                    </label>
                  </div>
                  <fieldset>
                    <legend>Bạn có phải là cựu sinh viên Văn Lang không? *</legend>
                    <div className={styles.radios}>
                      <label>
                        <input type="radio" name="isVluAlumnus" value="yes" required />
                        Có
                      </label>
                      <label>
                        <input type="radio" name="isVluAlumnus" value="no" required />
                        Không
                      </label>
                    </div>
                  </fieldset>
                </fieldset>
                <fieldset className={styles.card} disabled={busy}>
                  <legend>02 · Ngành và buổi tham dự</legend>
                  <label className={styles.field}>
                    Ngành thạc sĩ quan tâm *
                    <select
                      required
                      name="programme"
                      value={programme}
                      onChange={(e) => setProgramme(e.target.value)}
                    >
                      <option value="">Chọn ngành</option>
                      <option value="chua-xac-dinh">Chưa xác định ngành</option>
                      {event.sessions.map((session) => (
                        <optgroup
                          key={session.id}
                          label={`${session.startsAt.slice(5, 10).split("-").reverse().join("/")} · ${english ? session.enTitle : session.title}`}
                        >
                          {session.programs.map(([id, name]) => (
                            <option key={id} value={id}>
                              {t(name, session.enPrograms.find(([key]) => key === id)?.[1] || name)}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  {suggested && sessionOpen(suggested.id, now) ? (
                    <div className={own.suggestion}>
                      Ngành này được tư vấn ngày{" "}
                      {suggested.startsAt.slice(0, 10).split("-").reverse().join("/")},{" "}
                      {suggested.time} (giờ Việt Nam).
                      {!sessions.includes(suggested.id) ? (
                        <button
                          type="button"
                          className={styles.refresh}
                          onClick={() => setSessions((current) => [...current, suggested.id])}
                        >
                          Chọn buổi này
                        </button>
                      ) : (
                        " Bạn đã chọn buổi này."
                      )}
                    </div>
                  ) : null}
                  <fieldset ref={sessionError} tabIndex={-1} aria-describedby="session-hint">
                    <legend>Buổi tham dự *</legend>
                    <p id="session-hint" className={styles.hint}>
                      Chọn ít nhất một buổi. Bạn có thể tham dự nhiều buổi.
                    </p>
                    <div className={own.choices}>
                      {event.sessions.map((session) => (
                        <label key={session.id} className={styles.schedule}>
                          <input
                            type="checkbox"
                            name="sessionIds"
                            value={session.id}
                            checked={sessions.includes(session.id)}
                            disabled={!sessionOpen(session.id, now)}
                            onChange={(e) =>
                              setSessions((current) =>
                                e.target.checked
                                  ? [...current, session.id]
                                  : current.filter((id) => id !== session.id),
                              )
                            }
                          />
                          <span>
                            <strong>
                              {session.startsAt.slice(5, 10).split("-").reverse().join("/")} ·{" "}
                              {session.time}
                            </strong>
                            <small>
                              {english ? session.enShort : session.short}
                              {!sessionOpen(session.id, now) ? " · Đã kết thúc" : ""}
                            </small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </fieldset>
                <fieldset className={styles.card} disabled={busy}>
                  <legend>03 · Nhu cầu tư vấn</legend>
                  <label className={styles.field}>
                    Tình trạng hồ sơ (không bắt buộc)
                    <select name="applicationStage">
                      <option value="">Chọn tình trạng của bạn</option>
                      <option value="tim-hieu">Đang tìm hiểu chương trình</option>
                      <option value="chuan-bi-ho-so">Đang chuẩn bị hồ sơ</option>
                      <option value="da-dang-ky">Đã đăng ký xét tuyển, cần rà soát hồ sơ</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    Câu hỏi muốn gửi trước (không bắt buộc)
                    <textarea name="question" rows={3} maxLength={500} />
                  </label>
                </fieldset>
                <section className={styles.card}>
                  <label className={own.consent}>
                    <input type="checkbox" name="consent" required disabled={busy} />
                    <span>{consentText} *</span>
                  </label>
                  <div hidden>
                    <label>
                      Website
                      <input name="website" tabIndex={-1} autoComplete="off" />
                    </label>
                  </div>
                  {error ? (
                    <div ref={status} tabIndex={-1} role="alert" className={styles.error}>
                      {error}
                    </div>
                  ) : null}
                  <button type="submit" className={styles.submit} disabled={busy}>
                    {busy ? "Đang gửi…" : "Gửi đăng ký →"}
                  </button>
                </section>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
