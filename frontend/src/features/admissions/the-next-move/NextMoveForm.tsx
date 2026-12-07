"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "@/i18n/components/LocalizedLink";
import event from "../../../../../backend/src/modules/events/next-move.json";
import { isNextMoveSessionOpen as sessionOpen, nextMoveDatesLabel, nextMoveScheduleLabel } from "../../../../../backend/src/modules/events/next-move-schedule";
import styles from "../KnowledgeRegistration.module.css";
import own from "./next-move.module.css";

const consentText =
  "Tôi đồng ý để Viện Sau đại học Văn Lang sử dụng thông tin tôi cung cấp để tiếp nhận đăng ký, gửi thông tin tham dự và tư vấn về kỳ tuyển sinh này.";
const programmes = event.sessions.flatMap((session) => session.programs);

export function NextMoveForm({ initialNow }: { initialNow: number }) {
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
  const closed = now > Date.parse(event.closesAt);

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
            <p>{event.label}</p>
            <h1>The Next Move</h1>
            <p className={own.intro}>
              Tìm hiểu ngành học, trao đổi với đại diện các Khoa và nhận hướng dẫn chuẩn bị hồ sơ
              xét tuyển.
            </p>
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
            <strong>{nextMoveDatesLabel()}/12/2026</strong>
          </span>
          <span>{nextMoveScheduleLabel()}</span>
        </div>
        <section className={own.scheduleSection} aria-labelledby="next-move-schedule-title">
          <h2 id="next-move-schedule-title">Lịch tư vấn và lý do xếp nhóm</h2>
          <p>Ngày 13 và 20/12 từ 13:30–15:00. Ngày 18/12 từ 19:30–21:00, giờ Việt Nam.</p>
          <div className={own.scheduleTableWrap}>
            <table className={own.scheduleTable}>
              <thead><tr><th scope="col">Ngày</th><th scope="col">Nhóm ngành và nội dung</th><th scope="col">Lý do xếp lịch</th></tr></thead>
              <tbody>
                {event.sessions.map((session) => (
                  <tr key={session.id}>
                    <th scope="row"><time dateTime={session.startsAt}>{session.day}/12</time><small>{session.time}</small></th>
                    <td>{session.summary}</td>
                    <td>{session.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={own.scheduleNote}>* {event.scheduleNote}</p>
        </section>
        <div className={own.layout}>
          <aside className={own.sidebar} aria-label="Lịch tư vấn và hỗ trợ">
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
              <a href="tel:+84988486869">0988 48 6869</a>
              <a href="mailto:tuyensinh.sdh@vlu.edu.vn">tuyensinh.sdh@vlu.edu.vn</a>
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
                  Chuỗi The Next Move tháng 12/2026 đã kết thúc. Bạn có thể liên hệ Viện để được tư
                  vấn kỳ tuyển sinh tiếp theo.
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
                        <optgroup key={session.id} label={`${session.day}/12 · ${session.title}`}>
                          {session.programs.map(([id, name]) => (
                            <option key={id} value={id}>
                              {name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  {suggested && sessionOpen(suggested.id, now) ? (
                    <div className={own.suggestion}>
                      Ngành này được tư vấn ngày {suggested.day}/12, {suggested.time} (giờ Việt Nam).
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
                            <strong>{session.day}/12 · {session.time}</strong>
                            <small>
                              {session.short}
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
