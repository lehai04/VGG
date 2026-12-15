"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  Languages,
  Plus,
  PencilLine,
} from "lucide-react";
import { createXlsx } from "@/lib/create-xlsx";
import type { ManagedEventInput } from "../../../../backend/src/modules/events/managed-schema";
import { EventCreator } from "./EventFormBuilder";
import { NextMoveEditor } from "./NextMoveEditor";
import {
  collectRegistrationPages,
  combineRegistrationExports,
  infoSessionRegistrationExport,
  type InfoSessionExportEntry,
  type ExportSheet,
  managedRegistrationExport,
} from "./registration-exports";
import type { NextMoveConfig } from "../../../../backend/src/modules/events/next-move-schedule";
import { adminApi, displayDate } from "./api";
import styles from "./managed-events.module.css";

type EventItem = ManagedEventInput & {
  id: string;
  publishedAt: string;
  authorName?: string | null;
  _count: { submissions: number };
};
type Listing = { items: EventItem[]; total: number; totalPages: number };
type RegistrationListing = {
  event: EventItem;
  items: {
    id: string;
    answers: Record<string, string | string[]>;
    sessionIds: string[];
    locale: string;
    createdAt: string;
  }[];
  total: number;
  totalPages: number;
};
const website = (
  process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/vi"
)
  .replace(/\/$/, "")
  .replace(/\/(vi|en)$/, "");

export function EventManager({ create }: { create: boolean }) {
  return create ? <EventCreator /> : <EventList />;
}

function EventList() {
  const [infoConfiguration, setInfoConfiguration] = useState<{
    item: NextMoveConfig;
    revision: string | null;
  }>();
  const [updating, setUpdating] = useState<string>();
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [editInfoSession, setEditInfoSession] = useState(false);
  const [listing, setListing] = useState<Listing>();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    adminApi<{ item: NextMoveConfig; revision: string | null }>(
      "event-registrations/configuration",
      "GET",
      undefined,
      controller.signal,
    )
      .then((value) => {
        if (!controller.signal.aborted) setInfoConfiguration(value);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [retry, editInfoSession]);
  async function changeStatus(
    id: string,
    change: { isOpen?: boolean; visibility?: "PUBLIC" | "PRIVATE" },
  ) {
    setUpdating(id);
    setError("");
    setNotice("");
    try {
      if (id === "legacy-next-move") {
        if (!infoConfiguration) return;
        setInfoConfiguration(
          await adminApi<{ item: NextMoveConfig; revision: string | null }>(
            "event-registrations/configuration",
            "PATCH",
            { ...change, revision: infoConfiguration.revision },
          ),
        );
      } else {
        const { item } = await adminApi<{ item: EventItem }>(
          `events/${id}/status`,
          "PATCH",
          change,
        );
        setListing(
          (current) =>
            current && {
              ...current,
              items: current.items.map((event) =>
                event.id === id
                  ? {
                      ...event,
                      isOpen: item.isOpen,
                      visibility: item.visibility,
                    }
                  : event,
              ),
            },
        );
      }
      setNotice("Đã cập nhật trạng thái sự kiện.");
      window.dispatchEvent(new Event("cms:changed"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể cập nhật trạng thái.",
      );
      setRetry((value) => value + 1);
    } finally {
      setUpdating(undefined);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    adminApi<Listing>(
      `events?page=${page}&q=${encodeURIComponent(query)}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setListing(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [page, query, retry]);
  function navigate(next: number) {
    setListing(undefined);
    setError("");
    setSelectedIds([]);
    setPage(next);
  }
  const showLegacy =
    page === 1 &&
    (!query ||
      "the next move info session thạc sĩ".includes(query.toLowerCase()));
  const rows = [
    ...(showLegacy
      ? [
          {
            id: "legacy-next-move",
            title: infoConfiguration?.item.name
              ? `${infoConfiguration.item.name} · Info Session`
              : "The Next Move · Info Session",
            enTitle:
              infoConfiguration?.item.enLabel ?? "Postgraduate Info Session",
            path: "/admissions/the-next-move",
            authorName: null,
            publishedAt: null,
            registrationCount: null,
            registrationEnabled: true,
            isOpen: infoConfiguration?.item.isOpen ?? true,
            visibility: infoConfiguration?.item.visibility ?? "PUBLIC",
          },
        ]
      : []),
    ...(listing?.items ?? []).map((item) => ({
      ...item,
      path: `/news/events/${item.id}`,
      registrationCount: item._count.submissions,
    })),
  ];
  const selected = rows.filter((row) => selectedIds.includes(row.id));
  const allSelected = rows.length > 0 && selected.length === rows.length;
  async function exportSelected() {
    if (!selected.length || exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const sheets: ExportSheet[] = [];
      for (const row of selected) {
        if (row.id === "legacy-next-move") {
          const config = await adminApi<{ item: NextMoveConfig }>(
            "event-registrations/configuration",
          );
          const entries = await collectRegistrationPages(async (page) =>
            adminApi<{
              items: InfoSessionExportEntry[];
              total: number;
              totalPages: number;
            }>(`event-registrations?export=1&limit=100&page=${page}`),
          );
          const sheet = infoSessionRegistrationExport(entries, config.item);
          sheets.push({
            ...sheet,
            headers: ["Sự kiện", ...sheet.headers],
            widths: [45, ...sheet.widths],
            rows: sheet.rows.map((values) => [row.title, ...values]),
          });
        } else {
          let event: EventItem | undefined;
          const entries = await collectRegistrationPages(async (page) => {
            const result = await adminApi<RegistrationListing>(
              `events/${row.id}/registrations?limit=100&page=${page}`,
            );
            event ??= result.event;
            return result;
          });
          sheets.push(managedRegistrationExport(entries, event!));
        }
      }
      const sheet = combineRegistrationExports(sheets);
      const file = createXlsx(
        [
          { values: sheet.headers, style: 2 },
          ...sheet.rows.map((values) => ({ values, style: 3 })),
        ],
        {
          name: "Đăng ký sự kiện",
          frozenRows: 1,
          mergeTitle: false,
          widths: sheet.widths,
        },
      );
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Danh-sach-dang-ky-su-kien.xlsx";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Không thể xuất thông tin đăng ký.",
      );
    } finally {
      setExporting(false);
    }
  }
  if (active)
    return (
      <Registrations
        key={active}
        id={active}
        onBack={() => setActive(undefined)}
      />
    );
  if (editInfoSession)
    return <NextMoveEditor onBack={() => setEditInfoSession(false)} />;
  return (
    <section className={`${styles.workspace} ${styles.listWorkspace}`}>
      <header className={styles.heading}>
        <div>
          <h1>Danh sách sự kiện</h1>
          <p>Tất cả sự kiện đã đăng và đăng ký tham dự.</p>
        </div>
        <Link className={styles.primary} href="/admin/events/create">
          <Plus size={18} />
          Tạo sự kiện
        </Link>
      </header>
      {notice ? <p role="status">{notice}</p> : null}
      {exportError ? <p role="alert">{exportError}</p> : null}
      <form
        className={styles.searchBar}
        onSubmit={(e) => {
          e.preventDefault();
          setListing(undefined);
          setError("");
          setSelectedIds([]);
          setPage(1);
          setQuery(String(new FormData(e.currentTarget).get("q") || "").trim());
          setRetry((v) => v + 1);
        }}
      >
        <label>
          Tìm sự kiện
          <input
            name="q"
            placeholder="Tên tiếng Việt hoặc tiếng Anh"
            maxLength={250}
          />
        </label>
        <button type="submit">Tìm kiếm</button>
      </form>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              setRetry((v) => v + 1);
            }}
          >
            Thử lại
          </button>
        </p>
      ) : !listing ? (
        <p role="status">Đang tải sự kiện…</p>
      ) : (
        <>
          <div className={styles.listToolbar}>
            <span>
              {listing.total} sự kiện trong CMS
              {showLegacy ? " · 1 sự kiện hiện có" : ""}
            </span>
            {selected.length ? (
              <div className={styles.actions}>
                <span>Đã chọn {selected.length}</span>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void exportSelected()}
                >
                  <Download size={16} />
                  {exporting ? "Đang xuất…" : "Xuất đăng ký đầy đủ"}
                </button>
                <button type="button" onClick={() => setSelectedIds([])}>
                  Bỏ chọn
                </button>
              </div>
            ) : null}
          </div>
          <div className={styles.eventTableWrap}>
            <table
              className={styles.eventTable}
              aria-label="Danh sách sự kiện đã đăng"
            >
              <colgroup>
                <col className={styles.selectColumn} />
                <col className={styles.imageColumn} />
                <col />
                <col className={styles.categoryColumn} />
                <col className={styles.authorColumn} />
                <col className={styles.dateColumn} />
                <col className={styles.statusColumn} />
                <col className={styles.statusColumn} />
                <col className={styles.actionsColumn} />
              </colgroup>
              <thead>
                <tr>
                  <th className={styles.selectCell}>
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả sự kiện trên trang"
                      checked={allSelected}
                      disabled={!rows.length}
                      ref={(node) => {
                        if (node)
                          node.indeterminate =
                            selected.length > 0 && !allSelected;
                      }}
                      onChange={() =>
                        setSelectedIds(
                          allSelected ? [] : rows.map((row) => row.id),
                        )
                      }
                    />
                  </th>
                  <th className={styles.imageCell}>Ảnh</th>
                  <th className={styles.titleCell}>Tiêu đề sự kiện</th>
                  <th>Tag / Chuyên mục</th>
                  <th>Người đăng</th>
                  <th>Ngày đăng</th>
                  <th>Trạng thái</th>
                  <th>Quyền riêng tư</th>
                  <th className={styles.functionCell}>Chức năng</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    data-selected={selectedIds.includes(row.id) || undefined}
                  >
                    <td className={styles.selectCell}>
                      <input
                        type="checkbox"
                        aria-label={`Chọn sự kiện ${row.title}`}
                        checked={selectedIds.includes(row.id)}
                        onChange={() =>
                          setSelectedIds((current) =>
                            current.includes(row.id)
                              ? current.filter((id) => id !== row.id)
                              : [...current, row.id],
                          )
                        }
                      />
                    </td>
                    <td className={styles.imageCell}>
                      <span
                        className={styles.eventThumbnail}
                        title="Sự kiện chưa có ảnh đại diện"
                      >
                        <CalendarDays size={22} aria-hidden="true" />
                        <span className={styles.srOnly}>
                          Chưa có ảnh đại diện
                        </span>
                      </span>
                    </td>
                    <td className={styles.titleCell}>
                      <a
                        className={styles.eventTitle}
                        href={`${website}/vi${row.path}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {row.title}
                      </a>
                      <a
                        className={styles.eventPath}
                        href={`${website}/vi${row.path}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {row.path}
                      </a>
                      <small className={styles.eventTranslation}>
                        {row.enTitle}
                      </small>
                    </td>
                    <td>
                      <span className={styles.categoryTag}>Sự kiện</span>
                    </td>
                    <td>
                      {row.authorName || (
                        <span
                          className={styles.muted}
                          title="Sự kiện chưa lưu thông tin người đăng"
                        >
                          Chưa ghi nhận
                        </span>
                      )}
                    </td>
                    <td className={styles.dateCell}>
                      {row.publishedAt ? (
                        <time dateTime={row.publishedAt}>
                          {new Date(row.publishedAt).toLocaleDateString(
                            "vi-VN",
                            { timeZone: "Asia/Ho_Chi_Minh" },
                          )}
                        </time>
                      ) : (
                        <span title="Chưa ghi nhận ngày đăng">—</span>
                      )}
                    </td>
                    <td>
                      <select
                        className={styles.statusSelect}
                        data-open={row.isOpen}
                        aria-label={`Trạng thái ${row.title}`}
                        title="Trạng thái mở vẫn áp dụng hạn đăng ký và giờ kết thúc buổi."
                        value={row.isOpen ? "OPEN" : "CLOSED"}
                        disabled={
                          Boolean(updating) ||
                          (row.id === "legacy-next-move" && !infoConfiguration)
                        }
                        onChange={(e) =>
                          void changeStatus(row.id, {
                            isOpen: e.target.value === "OPEN",
                          })
                        }
                      >
                        <option value="OPEN">Đang mở</option>
                        <option value="CLOSED">Đã đóng</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className={styles.statusSelect}
                        data-visibility={row.visibility}
                        aria-label={`Quyền riêng tư ${row.title}`}
                        value={row.visibility}
                        disabled={
                          Boolean(updating) ||
                          (row.id === "legacy-next-move" && !infoConfiguration)
                        }
                        onChange={(e) =>
                          void changeStatus(row.id, {
                            visibility: e.target.value as "PUBLIC" | "PRIVATE",
                          })
                        }
                      >
                        <option value="PUBLIC">Công khai</option>
                        <option value="PRIVATE">Riêng tư</option>
                      </select>
                    </td>
                    <td className={styles.functionCell}>
                      <div className={styles.rowActions}>
                        <a
                          className={styles.viewAction}
                          href={`${website}/vi${row.path}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Xem sự kiện"
                          aria-label={`Xem sự kiện ${row.title}`}
                        >
                          <Eye size={18} />
                        </a>
                        {row.id === "legacy-next-move" ? (
                          <>
                            <button
                              type="button"
                              className={styles.registrationAction}
                              title="Chỉnh sửa Info Session"
                              aria-label="Chỉnh sửa Info Session"
                              onClick={() => setEditInfoSession(true)}
                            >
                              <PencilLine size={18} />
                            </button>
                            <Link
                              className={styles.registrationAction}
                              href="/admin/event-registrations"
                              title="Danh sách đăng ký"
                              aria-label={`Xem đăng ký ${row.title}`}
                            >
                              <ClipboardList size={18} />
                            </Link>
                          </>
                        ) : (
                          <button
                            className={styles.registrationAction}
                            type="button"
                            title={`${row.registrationCount} đăng ký`}
                            aria-label={`Xem ${row.registrationCount} đăng ký của ${row.title}`}
                            onClick={() => setActive(row.id)}
                          >
                            <ClipboardList size={18} />
                          </button>
                        )}
                        <a
                          className={styles.englishAction}
                          href={`${website}/en${row.path}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Xem bản tiếng Anh"
                          aria-label={`Xem bản tiếng Anh ${row.title}`}
                        >
                          <Languages size={18} />
                        </a>
                      </div>
                      <small className={styles.registrationCount}>
                        {row.registrationCount !== null
                          ? `${row.registrationCount} đăng ký`
                          : "Danh sách đăng ký"}
                        {!row.registrationEnabled ? " · Đã tắt form" : ""}
                      </small>
                    </td>
                  </tr>
                ))}
                {!rows.length ? (
                  <tr>
                    <td colSpan={9} className={styles.emptyList}>
                      Chưa có sự kiện phù hợp.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <nav
            className={styles.listPagination}
            aria-label="Phân trang sự kiện"
          >
            <button disabled={page <= 1} onClick={() => navigate(page - 1)}>
              Trang trước
            </button>
            <span>
              Trang {page} / {Math.max(1, listing.totalPages)}
            </span>
            <button
              disabled={page >= listing.totalPages}
              onClick={() => navigate(page + 1)}
            >
              Trang sau
            </button>
          </nav>
        </>
      )}
    </section>
  );
}

function Registrations({ id, onBack }: { id: string; onBack: () => void }) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [data, setData] = useState<RegistrationListing>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    adminApi<RegistrationListing>(
      `events/${id}/registrations?page=${page}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [id, page, retry]);
  async function exportRegistrations() {
    if (!data || exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const entries = await collectRegistrationPages(async (page) =>
        adminApi<RegistrationListing>(
          `events/${id}/registrations?page=${page}&limit=100`,
        ),
      );
      const sheet = managedRegistrationExport(entries, data.event);
      const workbook = createXlsx(
        [
          { values: sheet.headers, style: 2 },
          ...sheet.rows.map((values) => ({ values, style: 3 })),
        ],
        {
          name: "Đăng ký sự kiện",
          mergeTitle: false,
          frozenRows: 1,
          widths: sheet.widths,
        },
      );
      const url = URL.createObjectURL(workbook);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Dang-ky-su-kien-${id}.xlsx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Không thể xuất thông tin đăng ký.",
      );
    } finally {
      setExporting(false);
    }
  }
  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <h1>Danh sách đăng ký</h1>
        <button
          type="button"
          disabled={exporting || !data?.total}
          onClick={() => void exportRegistrations()}
        >
          <Download size={17} />
          {exporting ? "Đang xuất…" : "Xuất Excel đầy đủ"}
        </button>
        <button onClick={onBack}>Về danh sách sự kiện</button>
      </header>
      {exportError ? <p role="alert">{exportError}</p> : null}
      {error ? (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              setRetry((v) => v + 1);
            }}
          >
            Thử lại
          </button>
        </p>
      ) : !data ? (
        <p role="status">Đang tải đăng ký…</p>
      ) : (
        <>
          <h2>{data.event.title}</h2>
          <p>{data.total} đăng ký</p>
          {data.items.map((item) => (
            <article className={styles.card} key={item.id}>
              <p>
                {displayDate(item.createdAt)} ·{" "}
                {item.locale === "en" ? "English" : "Tiếng Việt"}
              </p>
              <p>
                {item.sessionIds
                  .map((sid) => {
                    const s = data.event.sessions.find((s) => s.id === sid);
                    return s
                      ? `${s.date.split("-").reverse().join("/")} ${s.startTime} · ${s.location}`
                      : sid;
                  })
                  .join("; ")}
              </p>
              <dl className={styles.answers}>
                {data.event.fields.map((f) => {
                  const answer = item.answers[f.id];
                  const render = (v: string) =>
                    f.options.find((o) => o.id === v)?.label || v;
                  return (
                    <div key={f.id}>
                      <dt>{f.label}</dt>
                      <dd>
                        {Array.isArray(answer)
                          ? answer.map(render).join("; ")
                          : answer
                            ? render(answer)
                            : "Chưa cung cấp"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </article>
          ))}
          {!data.items.length ? <p>Chưa có đăng ký tham dự.</p> : null}
          <div className={styles.actions}>
            <button
              disabled={page <= 1}
              onClick={() => {
                setData(undefined);
                setPage((v) => v - 1);
              }}
            >
              Trang trước
            </button>
            <span>
              Trang {page} / {Math.max(1, data.totalPages)}
            </span>
            <button
              disabled={page >= data.totalPages}
              onClick={() => {
                setData(undefined);
                setPage((v) => v + 1);
              }}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </section>
  );
}
