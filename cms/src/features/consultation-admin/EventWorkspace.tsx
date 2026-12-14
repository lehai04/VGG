"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Mail,
  Phone,
  RefreshCw,
  Save,
} from "lucide-react";
import { adminApi, displayDate, statuses, type Status } from "./api";
import { createXlsx } from "@/lib/create-xlsx";
import {
  defaultNextMove,
  type NextMoveConfig,
} from "../../../../backend/src/modules/events/next-move-schedule";
import { NextMoveEditor } from "./NextMoveEditor";
import styles from "./knowledge-workspace.module.css";
import own from "./event-workspace.module.css";

type Entry = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  programme: string;
  sessionIds: string[];
  status: Status;
  createdAt: string;
};
type Detail = Entry & {
  isVluAlumnus: boolean;
  applicationStage: string | null;
  question: string | null;
  consentVersion: string;
  consentAt: string;
  attribution: Record<string, string>;
  notes: string;
};
type Listing = {
  items: Entry[];
  total: number;
  page: number;
  totalPages: number;
};
const resource = "event-registrations";
const stageNames: Record<string, string> = {
  "tim-hieu": "Đang tìm hiểu chương trình",
  "chuan-bi-ho-so": "Đang chuẩn bị hồ sơ",
  "da-dang-ky": "Đã đăng ký xét tuyển, cần rà soát hồ sơ",
};
const formUrl = `${(process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/vi").replace(/\/$/, "")}/admissions/the-next-move`;

export function EventWorkspace() {
  const [event, setEvent] = useState(defaultNextMove);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    adminApi<{ item: NextMoveConfig }>(
      `${resource}/configuration`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setEvent(data.item);
      })
      .catch(() => {
        /* Existing registration names remain readable during a load failure. */
      });
    return () => controller.abort();
  }, [editing]);
  const programmes = event.sessions.flatMap((s) => s.programs);
  const programmeName = (id: string) =>
    [
      ...programmes,
      ...defaultNextMove.sessions.flatMap((s) => s.programs),
    ].find(([key]) => key === id)?.[1] ??
    (id === "chua-xac-dinh" ? "Chưa xác định ngành" : id);
  const sessionNames = (ids: string[]) =>
    ids
      .map((id) => {
        const value =
          event.sessions.find((s) => s.id === id)?.startsAt.slice(0, 10) ??
          (/^\d{4}-\d{2}-\d{2}$/.test(id) ? id : "");
        return value ? value.split("-").reverse().join("/") : id;
      })
      .join("; ");
  const [listing, setListing] = useState<Listing>();
  const [filters, setFilters] = useState({
    q: "",
    programme: "",
    session: "",
    status: "",
    page: 1,
  });
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState<string>();
  const [detail, setDetail] = useState<Detail>();
  const [status, setStatus] = useState<Status>("NEW");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const query = new URLSearchParams(
    Object.entries(filters)
      .map(([key, value]) => [key, String(value)])
      .filter(([, value]) => value !== ""),
  ).toString();

  useEffect(() => {
    const controller = new AbortController();
    adminApi<Listing>(
      `${resource}?${query}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setListing(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, attempt]);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    adminApi<{ item: Detail }>(
      `${resource}/${active}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then(({ item }) => {
        if (controller.signal.aborted) return;
        setDetail(item);
        setStatus(item.status);
        setNotes(item.notes);
        heading.current?.focus();
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [active]);

  function refresh() {
    setError("");
    setLoading(true);
    setAttempt((current) => current + 1);
  }
  function filter(key: "programme" | "session" | "status", value: string) {
    setError("");
    setLoading(true);
    setListing(undefined);
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    setLoading(true);
    setError("");
    setListing(undefined);
    setFilters((current) => ({ ...current, q, page: 1 }));
    setAttempt((current) => current + 1);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await adminApi(`${resource}/${detail.id}`, "PATCH", { status, notes });
      setDetail({ ...detail, status, notes });
      setNotice("Đã lưu trạng thái và ghi chú.");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu.");
    } finally {
      setSaving(false);
    }
  }
  async function exportRows() {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      const rows: Entry[] = [];
      const params = new URLSearchParams(query);
      params.set("limit", "100");
      for (let page = 1; ; page++) {
        params.set("page", String(page));
        const result = await adminApi<Listing>(`${resource}?${params}`);
        rows.push(...result.items);
        if (page >= result.totalPages) break;
      }
      const workbook = createXlsx(
        [
          {
            values: [
              "Họ tên",
              "Email",
              "Điện thoại",
              "Ngành",
              "Buổi tham dự",
              "Trạng thái",
              "Ngày đăng ký",
            ],
            style: 2,
          },
          ...rows.map((row) => ({
            values: [
              row.fullName,
              row.email,
              row.phone,
              programmeName(row.programme),
              sessionNames(row.sessionIds),
              statuses[row.status],
              displayDate(row.createdAt),
            ],
          })),
        ],
        {
          name: "Sự kiện",
          frozenRows: 1,
          mergeTitle: false,
          widths: [30, 36, 20, 40, 40, 24, 24],
        },
      );
      const url = URL.createObjectURL(workbook);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Sự kiện.xlsx";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xuất danh sách.",
      );
    } finally {
      setExporting(false);
    }
  }

  if (editing) return <NextMoveEditor onBack={() => setEditing(false)} />;
  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <div className={styles.titleGroup}>
          <span className={styles.titleIcon}>
            <CalendarDays />
          </span>
          <div>
            <h1>Sự kiện</h1>
            <p>{event.label}</p>
          </div>
        </div>
        <button
          type="button"
          className={styles.formLink}
          onClick={() => setEditing(true)}
        >
          Chỉnh sửa Info Session
        </button>
        <a
          className={styles.formLink}
          href={formUrl}
          target="_blank"
          rel="noreferrer"
        >
          Xem form <ArrowUpRight size={17} />
        </a>
      </header>
      {error ? (
        <p role="alert" className={styles.card}>
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className={styles.card}>
          {notice}
        </p>
      ) : null}
      {active ? (
        <>
          <button
            type="button"
            className={styles.refresh}
            disabled={saving}
            onClick={() => {
              setActive(undefined);
              setDetail(undefined);
              setError("");
              setNotice("");
            }}
          >
            <ArrowLeft size={16} />
            Danh sách đăng ký
          </button>
          {detail ? (
            <article
              className={own.detail}
              aria-labelledby="event-registration-name"
            >
              <header className={own.profileHeader}>
                <div className={own.identity}>
                  <span className={own.avatar} aria-hidden="true">
                    {detail.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(-2)
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <div>
                    <p className={own.profileLabel}>Hồ sơ đăng ký · Sự kiện</p>
                    <h2
                      id="event-registration-name"
                      ref={heading}
                      tabIndex={-1}
                    >
                      {detail.fullName}
                    </h2>
                    <p className={own.registeredAt}>
                      Đăng ký lúc {displayDate(detail.createdAt)}
                    </p>
                  </div>
                </div>
                <span className={own.statusBadge}>
                  {statuses[detail.status]}
                </span>
              </header>
              <div className={own.detailColumns}>
                <div className={own.profileContent}>
                  <section
                    className={own.infoSection}
                    aria-labelledby="event-contact-heading"
                  >
                    <h3 id="event-contact-heading">Thông tin liên hệ</h3>
                    <div className={own.contactLinks}>
                      <a href={`mailto:${detail.email}`}>
                        <Mail size={18} aria-hidden="true" />
                        {detail.email}
                      </a>
                      <a href={`tel:${detail.phone}`}>
                        <Phone size={18} aria-hidden="true" />
                        {detail.phone}
                      </a>
                    </div>
                    <p className={own.alumni}>
                      {detail.isVluAlumnus
                        ? "Cựu sinh viên Văn Lang"
                        : "Không phải cựu sinh viên Văn Lang"}
                    </p>
                  </section>
                  <section
                    className={own.infoSection}
                    aria-labelledby="event-interest-heading"
                  >
                    <h3 id="event-interest-heading">
                      Nguyện vọng & buổi tham dự
                    </h3>
                    <dl className={own.infoRows}>
                      <div>
                        <dt>Ngành quan tâm</dt>
                        <dd>{programmeName(detail.programme)}</dd>
                      </div>
                      <div>
                        <dt>Buổi tham dự</dt>
                        <dd>{sessionNames(detail.sessionIds)}</dd>
                      </div>
                      <div>
                        <dt>Tình trạng hồ sơ</dt>
                        <dd>
                          {stageNames[detail.applicationStage ?? ""] ??
                            "Chưa cung cấp"}
                        </dd>
                      </div>
                    </dl>
                  </section>
                  <section
                    className={own.infoSection}
                    aria-labelledby="event-question-heading"
                  >
                    <h3 id="event-question-heading">Câu hỏi gửi trước</h3>
                    <p className={own.question}>
                      {detail.question || "Chưa có câu hỏi gửi trước"}
                    </p>
                  </section>
                  <details className={own.consent}>
                    <summary>Xác nhận sử dụng thông tin</summary>
                    <p>
                      Đã đồng ý sử dụng thông tin để tư vấn tuyển sinh lúc{" "}
                      {displayDate(detail.consentAt)}.
                    </p>
                  </details>
                </div>
                <form className={own.edit} onSubmit={save}>
                  <div className={own.editHeading}>
                    <h3>Theo dõi & xử lý</h3>
                    <p>Cập nhật tiến độ liên hệ với người đăng ký.</p>
                  </div>
                  <label>
                    Trạng thái xử lý
                    <select
                      value={status}
                      disabled={saving}
                      onChange={(e) => setStatus(e.target.value as Status)}
                    >
                      {Object.entries(statuses).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ghi chú nội bộ
                    <textarea
                      rows={7}
                      value={notes}
                      maxLength={3000}
                      disabled={saving}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Nội dung trao đổi, việc cần làm tiếp theo…"
                      aria-describedby="event-notes-help"
                    />
                  </label>
                  <p id="event-notes-help" className={own.fieldHelp}>
                    Chỉ hiển thị trong CMS, không gửi cho người đăng ký.
                  </p>
                  <div className={own.editFooter}>
                    <span>
                      {status !== detail.status || notes !== detail.notes
                        ? "Có thay đổi chưa lưu"
                        : "Chưa có thay đổi"}
                    </span>
                    <button
                      type="submit"
                      className={styles.export}
                      disabled={
                        saving ||
                        (status === detail.status && notes === detail.notes)
                      }
                    >
                      <Save size={16} aria-hidden="true" />
                      {saving ? "Đang lưu…" : "Lưu thay đổi"}
                    </button>
                  </div>
                </form>
              </div>
            </article>
          ) : !error ? (
            <p role="status">Đang tải chi tiết…</p>
          ) : null}
        </>
      ) : (
        <section
          className={styles.listCard}
          aria-label="Danh sách đăng ký sự kiện"
        >
          <div className={styles.listHeader}>
            <div className={styles.listTitle}>
              <h2>Danh sách đăng ký</h2>
              <span className={styles.count}>{listing?.total ?? 0}</span>
            </div>
            <div className={styles.listActions}>
              <button
                type="button"
                className={styles.refresh}
                onClick={refresh}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Tải lại
              </button>
              <button
                type="button"
                className={styles.export}
                onClick={() => void exportRows()}
                disabled={exporting || loading || !listing?.total}
              >
                {exporting ? "Đang xuất…" : "Xuất Excel theo bộ lọc"}
              </button>
            </div>
          </div>
          <form className={own.filters} onSubmit={search}>
            <label>
              Tìm kiếm
              <input
                name="q"
                defaultValue={filters.q}
                maxLength={120}
                placeholder="Họ tên, email, điện thoại"
              />
            </label>
            <button className={styles.refresh} type="submit">
              Tìm
            </button>
            <label>
              Ngành
              <select
                value={filters.programme}
                onChange={(e) => filter("programme", e.target.value)}
              >
                <option value="">Tất cả ngành</option>
                <option value="chua-xac-dinh">Chưa xác định</option>
                {programmes.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Buổi
              <select
                value={filters.session}
                onChange={(e) => filter("session", e.target.value)}
              >
                <option value="">Tất cả buổi</option>
                {event.sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.startsAt
                      .slice(0, 10)
                      .split("-")
                      .reverse()
                      .join("/")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trạng thái
              <select
                value={filters.status}
                onChange={(e) => filter("status", e.target.value)}
              >
                <option value="">Tất cả trạng thái</option>
                {Object.entries(statuses).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </form>
          {loading ? (
            <p role="status" className={styles.empty}>
              Đang tải danh sách…
            </p>
          ) : !listing?.items.length ? (
            <div className={styles.empty}>
              <h3>
                {error ? "Chưa tải được danh sách" : "Chưa có đăng ký phù hợp"}
              </h3>
              <p>
                {error
                  ? "Bấm Tải lại để thử lại."
                  : "Các đăng ký mới sẽ xuất hiện tại đây."}
              </p>
            </div>
          ) : (
            <div className={styles.tableScroll}>
              <table>
                <thead>
                  <tr>
                    {[
                      "Họ tên",
                      "Liên hệ",
                      "Ngành",
                      "Buổi",
                      "Trạng thái",
                      "Ngày đăng ký",
                    ].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {listing.items.map((item) => (
                    <tr key={item.id}>
                      <td data-label="Họ tên">
                        <button
                          className={styles.link}
                          type="button"
                          onClick={() => {
                            setActive(item.id);
                            setDetail(undefined);
                            setError("");
                            setNotice("");
                          }}
                        >
                          {item.fullName}
                        </button>
                      </td>
                      <td data-label="Liên hệ">
                        {item.email}
                        <br />
                        {item.phone}
                      </td>
                      <td data-label="Ngành">
                        {programmeName(item.programme)}
                      </td>
                      <td data-label="Buổi">{sessionNames(item.sessionIds)}</td>
                      <td data-label="Trạng thái">{statuses[item.status]}</td>
                      <td data-label="Ngày đăng ký">
                        {displayDate(item.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <nav className={own.pagination} aria-label="Phân trang đăng ký">
            <button
              className={styles.refresh}
              disabled={loading || filters.page <= 1}
              onClick={() => {
                setLoading(true);
                setFilters((current) => ({
                  ...current,
                  page: current.page - 1,
                }));
              }}
            >
              Trước
            </button>
            <span>
              Trang {filters.page}/{Math.max(1, listing?.totalPages ?? 1)}
            </span>
            <button
              className={styles.refresh}
              disabled={
                loading || !listing || filters.page >= listing.totalPages
              }
              onClick={() => {
                setLoading(true);
                setFilters((current) => ({
                  ...current,
                  page: current.page + 1,
                }));
              }}
            >
              Sau
            </button>
          </nav>
        </section>
      )}
    </section>
  );
}
