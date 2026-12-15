"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, Plus, Save, Trash2 } from "lucide-react";
import type { NextMoveConfig } from "../../../../backend/src/modules/events/next-move-schedule";
import { useUnsavedChanges } from "@/components/cms-next/useUnsavedChanges";
import { adminApi } from "./api";
import styles from "./next-move-editor.module.css";

type EditableSession = NextMoveConfig["sessions"][number] & {
  archived: boolean;
};
type Configuration = { item: NextMoveConfig; revision: string | null };
const resource = "event-registrations/configuration";
const localDateTime = (value: string) =>
  new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 16);
export function NextMoveEditor({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<Configuration>();
  const [english, setEnglish] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(0);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const submitting = useRef(false);
  useUnsavedChanges(dirty);
  useEffect(() => {
    const controller = new AbortController();
    adminApi<Configuration>(resource, "GET", undefined, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          setData(value);
          setError("");
          setDirty(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [loading]);
  function update(patch: Partial<NextMoveConfig>) {
    setData(
      (current) =>
        current && { ...current, item: { ...current.item, ...patch } },
    );
    setDirty(true);
    setNotice("");
    setError("");
  }
  const editableSessions: EditableSession[] = data
    ? [
        ...data.item.sessions.map((s) => ({ ...s, archived: false })),
        ...data.item.archivedSessions.map((s) => ({ ...s, archived: true })),
      ]
    : [];
  function updateSessions(sessions: EditableSession[]) {
    const clean = ({ archived, ...session }: EditableSession) => {
      void archived;
      return session;
    };
    update({
      sessions: sessions.filter((s) => !s.archived).map(clean),
      archivedSessions: sessions.filter((s) => s.archived).map(clean),
    });
  }
  function session(
    index: number,
    patch: Partial<NextMoveConfig["sessions"][number]>,
  ) {
    updateSessions(
      editableSessions.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    );
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!data || submitting.current) return;
    if (!data.item.sessions.length) {
      setError("Thêm ít nhất một buổi tổ chức trước khi lưu Info Session.");
      return;
    }
    const emptySession = editableSessions.findIndex(
      (s) => !s.archived && !s.programs.length,
    );
    if (emptySession >= 0) {
      const session = editableSessions[emptySession];
      setError(
        `Buổi ${emptySession + 1} (${session.title}) chưa có ngành. Hãy thêm ngành, chuyển ngành từ buổi khác sang hoặc bỏ buổi này trước khi lưu.`,
      );
      const panel =
        e.currentTarget.querySelectorAll<HTMLDetailsElement>("details")[
          emptySession
        ];
      if (panel) {
        panel.open = true;
        panel.querySelector<HTMLButtonElement>("[data-add-programme]")?.focus();
      }
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      setData(await adminApi<Configuration>(resource, "PUT", data));
      setDirty(false);
      setNotice(
        "Đã lưu. Website và form đăng ký sẽ dùng nội dung mới khi tải lại trang.",
      );
      window.dispatchEvent(new Event("cms:changed"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  if (!data)
    return (
      <section className={styles.editor}>
        <button onClick={onBack}>← Danh sách sự kiện</button>
        {error ? (
          <p role="alert">
            {error}{" "}
            <button onClick={() => setLoading((v) => v + 1)}>Thử lại</button>
          </p>
        ) : (
          <p role="status">Đang tải Info Session…</p>
        )}
      </section>
    );
  const event = data.item;
  return (
    <form className={styles.editor} onSubmit={save}>
      <header className={styles.heading}>
        <div>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              if (
                !dirty ||
                window.confirm("Bạn có thay đổi chưa lưu. Rời trang?")
              )
                onBack();
            }}
          >
            <ArrowLeft size={16} /> Danh sách sự kiện
          </button>
          <h1>
            <CalendarDays /> Chỉnh sửa Info Session
          </h1>
          <p>Cập nhật lịch, ngành và nội dung trực tiếp cho sự kiện đang có.</p>
        </div>
        <button
          type="submit"
          className={styles.save}
          disabled={saving || !dirty}
        >
          <Save size={17} />
          {saving ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </header>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}{" "}
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              if (
                !dirty ||
                window.confirm("Tải lại sẽ bỏ các thay đổi chưa lưu. Tiếp tục?")
              ) {
                setData(undefined);
                setLoading((v) => v + 1);
              }
            }}
          >
            Tải lại dữ liệu
          </button>
        </p>
      ) : null}
      {notice ? (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      ) : null}
      <fieldset disabled={saving}>
        <div className={styles.language}>
          <label>
            Ngôn ngữ nội dung
            <select
              value={english ? "en" : "vi"}
              onChange={(e) => setEnglish(e.target.value === "en")}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </label>
          <span>Ngày giờ, danh sách ngành và thông tin hỗ trợ dùng chung.</span>
        </div>
        <section className={styles.panel}>
          <h2>Thông tin sự kiện</h2>
          <div className={styles.grid}>
            <label>
              Trạng thái
              <select
                value={event.isOpen ? "OPEN" : "CLOSED"}
                onChange={(e) => update({ isOpen: e.target.value === "OPEN" })}
              >
                <option value="OPEN">Đang mở</option>
                <option value="CLOSED">Đã đóng</option>
              </select>
            </label>
            <label>
              Quyền riêng tư
              <select
                value={event.visibility}
                onChange={(e) =>
                  update({ visibility: e.target.value as "PUBLIC" | "PRIVATE" })
                }
              >
                <option value="PUBLIC">Công khai</option>
                <option value="PRIVATE">Riêng tư</option>
              </select>
            </label>
            <label>
              Tên sự kiện
              <input
                required
                maxLength={250}
                value={event.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Nhãn giới thiệu {english ? "(English)" : ""}
              <input
                required
                maxLength={250}
                value={english ? event.enLabel : event.label}
                onChange={(e) =>
                  update(
                    english
                      ? { enLabel: e.target.value }
                      : { label: e.target.value },
                  )
                }
              />
            </label>
            <label className={styles.full}>
              Mô tả / lời giới thiệu {english ? "(English)" : ""}
              <textarea
                rows={3}
                maxLength={5000}
                value={english ? event.enIntroduction : event.introduction}
                onChange={(e) =>
                  update(
                    english
                      ? { enIntroduction: e.target.value }
                      : { introduction: e.target.value },
                  )
                }
              />
            </label>
            <label>
              Hạn nhận đăng ký · giờ Việt Nam
              <input
                required
                type="datetime-local"
                value={localDateTime(event.closesAt)}
                onChange={(e) => {
                  if (e.target.value)
                    update({ closesAt: `${e.target.value}:00+07:00` });
                }}
              />
            </label>
            <label>
              Số điện thoại hỗ trợ
              <input
                maxLength={30}
                value={event.supportPhone}
                onChange={(e) => update({ supportPhone: e.target.value })}
              />
            </label>
            <label>
              Email hỗ trợ
              <input
                type="email"
                value={event.supportEmail}
                onChange={(e) => update({ supportEmail: e.target.value })}
              />
            </label>
          </div>
        </section>
        <section className={styles.panel}>
          <h2>Lịch tư vấn và ngành tham dự</h2>
          <p>
            Chỉnh lịch và nội dung từng buổi; chuyển ngành sang buổi khác bằng
            danh sách bên cạnh. Các đăng ký đã có vẫn được giữ khi bạn bỏ buổi
            hoặc ngành.
          </p>
          {editableSessions.map((s, index) => (
            <details className={styles.session} key={s.id} open>
              <summary>
                Buổi {index + 1} ·{" "}
                {s.startsAt.slice(0, 10).split("-").reverse().join("/")} ·{" "}
                {english ? s.enTitle : s.title}
                {s.archived ? " · Buổi đã diễn ra" : ""}
              </summary>
              {s.archived ? (
                <p>
                  Buổi này hiển thị trong lịch tư vấn và không nhận đăng ký mới.
                  Bạn có thể chỉnh sửa ngày giờ, nội dung và ngành bên dưới.
                </p>
              ) : null}
              <div className={styles.grid}>
                <label>
                  Bắt đầu · giờ Việt Nam
                  <input
                    required
                    type="datetime-local"
                    value={s.startsAt.slice(0, 16)}
                    onChange={(e) => {
                      if (e.target.value)
                        session(index, {
                          startsAt: `${e.target.value}:00+07:00`,
                        });
                    }}
                  />
                </label>
                <label>
                  Kết thúc · giờ Việt Nam
                  <input
                    required
                    type="datetime-local"
                    value={s.endsAt.slice(0, 16)}
                    onChange={(e) => {
                      if (e.target.value)
                        session(index, {
                          endsAt: `${e.target.value}:00+07:00`,
                        });
                    }}
                  />
                </label>
                <label>
                  Tiêu đề buổi {english ? "(English)" : ""}
                  <input
                    required
                    maxLength={250}
                    value={english ? s.enTitle : s.title}
                    onChange={(e) =>
                      session(
                        index,
                        english
                          ? { enTitle: e.target.value }
                          : { title: e.target.value },
                      )
                    }
                  />
                </label>
                <label>
                  Tên ngắn trong form {english ? "(English)" : ""}
                  <input
                    required
                    maxLength={250}
                    value={english ? s.enShort : s.short}
                    onChange={(e) =>
                      session(
                        index,
                        english
                          ? { enShort: e.target.value }
                          : { short: e.target.value },
                      )
                    }
                  />
                </label>
                <label className={styles.full}>
                  Mô tả buổi {english ? "(English)" : ""}
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={english ? s.enSummary : s.summary}
                    onChange={(e) =>
                      session(
                        index,
                        english
                          ? { enSummary: e.target.value }
                          : { summary: e.target.value },
                      )
                    }
                  />
                </label>
              </div>
              <h3>Ngành của buổi này {english ? "· English" : ""}</h3>
              {!s.archived && !s.programs.length ? (
                <p className={styles.emptyProgrammes} role="status">
                  Buổi này chưa có ngành. Bấm “Thêm ngành”, chuyển ngành từ buổi
                  khác sang hoặc bỏ buổi nếu không sử dụng.
                </p>
              ) : null}
              {s.programs.map(([id, name], p) => (
                <div key={id} className={styles.programme}>
                  <input
                    aria-label={`Tên ngành ${p + 1} buổi ${index + 1}${english ? " English" : ""}`}
                    required
                    maxLength={250}
                    value={
                      english
                        ? (s.enPrograms.find(([key]) => key === id)?.[1] ??
                          name)
                        : name
                    }
                    onChange={(e) =>
                      session(
                        index,
                        english
                          ? {
                              enPrograms: [
                                ...s.enPrograms.filter(([key]) => key !== id),
                                [id, e.target.value],
                              ],
                            }
                          : {
                              programs: s.programs.map((pair, i) =>
                                i === p ? [id, e.target.value] : pair,
                              ),
                            },
                      )
                    }
                  />
                  <select
                    aria-label={`Chuyển ngành ${name} sang buổi`}
                    value={index}
                    onChange={(e) => {
                      const target = Number(e.target.value);
                      const translated = s.enPrograms.find(
                        ([key]) => key === id,
                      );
                      updateSessions(
                        editableSessions.map((entry, i) =>
                          i === index
                            ? {
                                ...entry,
                                programs: entry.programs.filter(
                                  ([key]) => key !== id,
                                ),
                                enPrograms: entry.enPrograms.filter(
                                  ([key]) => key !== id,
                                ),
                              }
                            : i === target
                              ? {
                                  ...entry,
                                  programs: [...entry.programs, [id, name]],
                                  enPrograms: translated
                                    ? [...entry.enPrograms, translated]
                                    : entry.enPrograms,
                                }
                              : entry,
                        ),
                      );
                    }}
                  >
                    {editableSessions.map(
                      (entry, i) =>
                        entry.archived === s.archived && (
                          <option
                            key={entry.id}
                            value={i}
                            disabled={
                              i !== index &&
                              entry.programs.some(([key]) => key === id)
                            }
                          >
                            Buổi {i + 1} ·{" "}
                            {entry.startsAt
                              .slice(5, 10)
                              .split("-")
                              .reverse()
                              .join("/")}
                          </option>
                        ),
                    )}
                  </select>
                  <button
                    type="button"
                    aria-label={`Xóa ngành ${name}`}
                    onClick={() =>
                      session(index, {
                        programs: s.programs.filter(([key]) => key !== id),
                        enPrograms: s.enPrograms.filter(([key]) => key !== id),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <div className={styles.actions}>
                <button
                  type="button"
                  data-add-programme
                  onClick={() =>
                    session(index, {
                      programs: [
                        ...s.programs,
                        [`nganh-${crypto.randomUUID()}`, "Ngành mới"],
                      ],
                    })
                  }
                >
                  <Plus size={16} /> Thêm ngành
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Bỏ buổi này khỏi lịch tư vấn và form đăng ký mới? Các đăng ký đã có vẫn được giữ.",
                      )
                    )
                      updateSessions(
                        editableSessions.filter((_, i) => i !== index),
                      );
                  }}
                >
                  <Trash2 size={16} /> Bỏ buổi
                </button>
              </div>
            </details>
          ))}
          <button
            type="button"
            onClick={() => {
              const date =
                event.sessions.at(-1)?.startsAt.slice(0, 10) ||
                new Date().toISOString().slice(0, 10);
              update({
                sessions: [
                  ...event.sessions,
                  {
                    id: `session-${crypto.randomUUID()}`,
                    day: date.slice(8),
                    time: "13:30–15:00",
                    startsAt: `${date}T13:30:00+07:00`,
                    endsAt: `${date}T15:00:00+07:00`,
                    title: "Buổi tư vấn mới",
                    enTitle: "New counselling session",
                    short: "Buổi tư vấn",
                    enShort: "Counselling session",
                    summary: "",
                    enSummary: "",
                    programs: [],
                    enPrograms: [],
                    reason: "",
                  },
                ],
              });
            }}
          >
            <Plus size={16} /> Thêm buổi tổ chức
          </button>
        </section>
      </fieldset>
    </form>
  );
}
