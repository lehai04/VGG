"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  ClipboardList,
  Download,
  Eye,
  Languages,
  Plus,
  Trash2,
} from "lucide-react";
import { createXlsx } from "@/lib/create-xlsx";
import type { ManagedEventInput } from "../../../../backend/src/modules/events/managed-schema";
import { useUnsavedChanges } from "@/components/cms-next/useUnsavedChanges";
import { adminApi, displayDate } from "./api";
import styles from "./managed-events.module.css";

type Field = ManagedEventInput["fields"][number];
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
const types: [Field["type"], string][] = [
  ["text", "Trả lời ngắn"],
  ["textarea", "Trả lời dài"],
  ["email", "Email"],
  ["tel", "Điện thoại"],
  ["number", "Số"],
  ["date", "Ngày"],
  ["single", "Chọn một đáp án"],
  ["multiple", "Chọn nhiều đáp án"],
  ["select", "Danh sách thả xuống"],
];
const choiceType = (type: string) =>
  ["single", "multiple", "select"].includes(type);
const uid = () => crypto.randomUUID();
const newSession = () => ({
  id: uid(),
  date: "",
  startTime: "",
  endTime: "",
  location: "",
  enLocation: "",
});
const defaultFields: Field[] = [
  {
    id: "fullName",
    type: "text",
    label: "Họ và tên",
    enLabel: "Full name",
    required: true,
    options: [],
  },
  {
    id: "email",
    type: "email",
    label: "Email",
    enLabel: "Email",
    required: true,
    options: [],
  },
  {
    id: "phone",
    type: "tel",
    label: "Điện thoại",
    enLabel: "Phone number",
    required: true,
    options: [],
  },
];
const website = (
  process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/vi"
)
  .replace(/\/$/, "")
  .replace(/\/(vi|en)$/, "");

export function EventManager({ create }: { create: boolean }) {
  return create ? <EventCreator /> : <EventList />;
}

function EventCreator() {
  const [form, setForm] = useState<ManagedEventInput>(() => ({
    title: "",
    enTitle: "",
    description: "",
    enDescription: "",
    sessions: [newSession()],
    registrationEnabled: true,
    fields: defaultFields,
  }));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: string }>();
  const [error, setError] = useState("");
  const [previewLocale, setPreviewLocale] = useState<"vi" | "en">("vi");
  const submitting = useRef(false);
  useUnsavedChanges(dirty);
  function update(patch: Partial<ManagedEventInput>) {
    setForm((current) => ({ ...current, ...patch }));
    setDirty(true);
    setCreated(undefined);
  }
  function updateField(id: string, patch: Partial<Field>) {
    update({
      fields: form.fields.map((field) =>
        field.id === id ? { ...field, ...patch } : field,
      ),
    });
  }
  function moveField(index: number, direction: number) {
    const fields = [...form.fields];
    [fields[index], fields[index + direction]] = [
      fields[index + direction],
      fields[index],
    ];
    update({ fields });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting.current || created) return;
    setError("");
    if (
      form.registrationEnabled &&
      (!form.fields.length ||
        form.fields.some((f) => choiceType(f.type) && f.options.length < 2))
    ) {
      setError(
        "Thêm ít nhất một câu hỏi. Câu hỏi lựa chọn cần ít nhất hai đáp án.",
      );
      return;
    }
    if (form.sessions.some((s) => s.endTime && s.endTime <= s.startTime)) {
      setError("Giờ kết thúc phải sau giờ bắt đầu trong cùng ngày.");
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      const { item } = await adminApi<{ item: EventItem }>("events", "POST", {
        ...form,
        fields: form.registrationEnabled ? form.fields : [],
      });
      setCreated(item);
      setDirty(false);
      window.dispatchEvent(new Event("cms:changed"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo sự kiện.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <div>
          <h1>Tạo sự kiện</h1>
          <p>Nội dung tiếng Việt và tiếng Anh · Múi giờ Việt Nam (UTC+7)</p>
        </div>
        <Link href="/admin/events">Danh sách sự kiện</Link>
      </header>
      {created ? (
        <div className={styles.card} role="status">
          <h2>Đã tạo và đăng sự kiện</h2>
          <div className={styles.actions}>
            <Link href="/admin/events">Về danh sách sự kiện</Link>
            <a
              href={`${website}/vi/news/events/${created.id}`}
              target="_blank"
              rel="noreferrer"
            >
              Xem tiếng Việt ↗
            </a>
            <a
              href={`${website}/en/news/events/${created.id}`}
              target="_blank"
              rel="noreferrer"
            >
              View in English ↗
            </a>
          </div>
        </div>
      ) : null}
      <form onSubmit={submit}>
        <fieldset
          disabled={saving || Boolean(created)}
          style={{ border: 0, padding: 0, margin: 0 }}
        >
          <section className={styles.card}>
            <h2>Thông tin sự kiện</h2>
            <div className={styles.grid}>
              <label>
                Tên sự kiện (VI)
                <input
                  required
                  maxLength={250}
                  value={form.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label>
                Event name (EN)
                <input
                  required
                  lang="en"
                  maxLength={250}
                  value={form.enTitle}
                  onChange={(e) => update({ enTitle: e.target.value })}
                />
              </label>
              <label>
                Nội dung mô tả (VI)
                <textarea
                  required
                  rows={7}
                  maxLength={30000}
                  value={form.description}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </label>
              <label>
                Description (EN)
                <textarea
                  required
                  lang="en"
                  rows={7}
                  maxLength={30000}
                  value={form.enDescription}
                  onChange={(e) => update({ enDescription: e.target.value })}
                />
              </label>
            </div>
          </section>
          <section className={styles.card}>
            <h2>Thời gian và địa điểm tổ chức</h2>
            <p className={styles.hint}>
              Mỗi dòng là một ngày và khung giờ. Có thể thêm nhiều khung giờ
              trong cùng ngày.
            </p>
            {form.sessions.map((session, index) => (
              <fieldset key={session.id}>
                <legend>Ngày tổ chức {index + 1}</legend>
                <div className={styles.grid}>
                  <label>
                    Ngày / tháng / năm
                    <input
                      required
                      type="date"
                      value={session.date}
                      onChange={(e) =>
                        update({
                          sessions: form.sessions.map((s) =>
                            s.id === session.id
                              ? { ...s, date: e.target.value }
                              : s,
                          ),
                        })
                      }
                    />
                  </label>
                  <div className={styles.grid}>
                    <label>
                      Giờ bắt đầu
                      <input
                        required
                        type="time"
                        value={session.startTime}
                        onChange={(e) =>
                          update({
                            sessions: form.sessions.map((s) =>
                              s.id === session.id
                                ? { ...s, startTime: e.target.value }
                                : s,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Giờ kết thúc
                      <input
                        type="time"
                        value={session.endTime}
                        onChange={(e) =>
                          update({
                            sessions: form.sessions.map((s) =>
                              s.id === session.id
                                ? { ...s, endTime: e.target.value }
                                : s,
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Địa điểm (VI)
                    <input
                      required
                      maxLength={500}
                      value={session.location}
                      onChange={(e) =>
                        update({
                          sessions: form.sessions.map((s) =>
                            s.id === session.id
                              ? { ...s, location: e.target.value }
                              : s,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Venue (EN)
                    <input
                      required
                      lang="en"
                      maxLength={500}
                      value={session.enLocation}
                      onChange={(e) =>
                        update({
                          sessions: form.sessions.map((s) =>
                            s.id === session.id
                              ? { ...s, enLocation: e.target.value }
                              : s,
                          ),
                        })
                      }
                    />
                  </label>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    disabled={form.sessions.length === 1}
                    onClick={() =>
                      update({
                        sessions: form.sessions.filter(
                          (s) => s.id !== session.id,
                        ),
                      })
                    }
                  >
                    <Trash2 size={16} /> Xóa ngày {index + 1}
                  </button>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              disabled={form.sessions.length >= 100}
              onClick={() =>
                update({ sessions: [...form.sessions, newSession()] })
              }
            >
              <Plus size={16} /> Thêm ngày tổ chức
            </button>
          </section>
          <section className={styles.card}>
            <h2>Tùy chọn đăng ký</h2>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={form.registrationEnabled}
                onChange={(e) =>
                  update({ registrationEnabled: e.target.checked })
                }
              />
              Cho phép đăng ký tham dự
            </label>
            {form.registrationEnabled ? (
              <>
                <p className={styles.hint}>
                  Thêm câu hỏi, chọn loại trả lời, nhập hai ngôn ngữ và đánh dấu
                  các thông tin bắt buộc.
                </p>
                {form.fields.map((field, index) => (
                  <fieldset className={styles.question} key={field.id}>
                    <legend>Câu hỏi {index + 1}</legend>
                    <div className={styles.grid}>
                      <label>
                        Nhãn câu hỏi (VI)
                        <input
                          required
                          maxLength={250}
                          value={field.label}
                          onChange={(e) =>
                            updateField(field.id, { label: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Question label (EN)
                        <input
                          required
                          lang="en"
                          maxLength={250}
                          value={field.enLabel}
                          onChange={(e) =>
                            updateField(field.id, { enLabel: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Loại câu trả lời
                        <select
                          value={field.type}
                          onChange={(e) =>
                            updateField(field.id, {
                              type: e.target.value as Field["type"],
                              options: choiceType(e.target.value)
                                ? field.options.length
                                  ? field.options
                                  : [
                                      { id: uid(), label: "", enLabel: "" },
                                      { id: uid(), label: "", enLabel: "" },
                                    ]
                                : [],
                            })
                          }
                        >
                          {types.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={styles.check}>
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            updateField(field.id, {
                              required: e.target.checked,
                            })
                          }
                        />
                        Bắt buộc trả lời
                      </label>
                    </div>
                    {choiceType(field.type) ? (
                      <div className={styles.options}>
                        {field.options.map((option, optionIndex) => (
                          <div className={styles.option} key={option.id}>
                            <label>
                              Đáp án {optionIndex + 1} (VI)
                              <input
                                required
                                maxLength={250}
                                value={option.label}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    options: field.options.map((o) =>
                                      o.id === option.id
                                        ? { ...o, label: e.target.value }
                                        : o,
                                    ),
                                  })
                                }
                              />
                            </label>
                            <label>
                              Option {optionIndex + 1} (EN)
                              <input
                                required
                                lang="en"
                                maxLength={250}
                                value={option.enLabel}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    options: field.options.map((o) =>
                                      o.id === option.id
                                        ? { ...o, enLabel: e.target.value }
                                        : o,
                                    ),
                                  })
                                }
                              />
                            </label>
                            <button
                              type="button"
                              aria-label={`Xóa đáp án ${optionIndex + 1}`}
                              onClick={() =>
                                updateField(field.id, {
                                  options: field.options.filter(
                                    (o) => o.id !== option.id,
                                  ),
                                })
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          disabled={field.options.length >= 50}
                          onClick={() =>
                            updateField(field.id, {
                              options: [
                                ...field.options,
                                { id: uid(), label: "", enLabel: "" },
                              ],
                            })
                          }
                        >
                          Thêm đáp án
                        </button>
                      </div>
                    ) : null}
                    <div className={styles.actions}>
                      <button
                        type="button"
                        disabled={index === 0}
                        aria-label={`Đưa câu hỏi ${index + 1} lên`}
                        onClick={() => moveField(index, -1)}
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={index === form.fields.length - 1}
                        aria-label={`Đưa câu hỏi ${index + 1} xuống`}
                        onClick={() => moveField(index, 1)}
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            fields: form.fields.filter(
                              (f) => f.id !== field.id,
                            ),
                          })
                        }
                      >
                        <Trash2 size={16} /> Xóa câu hỏi
                      </button>
                    </div>
                  </fieldset>
                ))}
                <button
                  type="button"
                  disabled={form.fields.length >= 50}
                  onClick={() =>
                    update({
                      fields: [
                        ...form.fields,
                        {
                          id: uid(),
                          label: "",
                          enLabel: "",
                          type: "text",
                          required: false,
                          options: [],
                        },
                      ],
                    })
                  }
                >
                  <Plus size={16} />
                  Thêm câu hỏi
                </button>
                <details className={styles.preview}>
                  <summary>Xem trước form đăng ký</summary>
                  <label>
                    Ngôn ngữ xem trước
                    <select
                      value={previewLocale}
                      onChange={(e) =>
                        setPreviewLocale(e.target.value as "vi" | "en")
                      }
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                    </select>
                  </label>
                  <fieldset disabled>
                    <legend>
                      {previewLocale === "vi"
                        ? "Đăng ký tham dự"
                        : "Event registration"}
                    </legend>
                    {form.fields.map((field) => (
                      <div key={field.id}>
                        <p>
                          {previewLocale === "vi" ? field.label : field.enLabel}
                          {field.required ? " *" : ""}
                        </p>
                        {field.type === "select" ? (
                          <select
                            aria-label={
                              previewLocale === "vi"
                                ? field.label
                                : field.enLabel
                            }
                            defaultValue=""
                          >
                            <option value="">
                              {previewLocale === "vi"
                                ? "Chọn đáp án"
                                : "Choose an option"}
                            </option>
                            {field.options.map((option) => (
                              <option key={option.id} value={option.id}>
                                {previewLocale === "vi"
                                  ? option.label
                                  : option.enLabel}
                              </option>
                            ))}
                          </select>
                        ) : choiceType(field.type) ? (
                          field.options.map((option) => (
                            <label className={styles.check} key={option.id}>
                              <input
                                type={
                                  field.type === "multiple"
                                    ? "checkbox"
                                    : "radio"
                                }
                                name={`preview-${field.id}`}
                              />
                              {previewLocale === "vi"
                                ? option.label
                                : option.enLabel}
                            </label>
                          ))
                        ) : field.type === "textarea" ? (
                          <textarea rows={3} />
                        ) : (
                          <input type={field.type} />
                        )}
                      </div>
                    ))}
                  </fieldset>
                </details>
              </>
            ) : (
              <p>Sự kiện chỉ hiển thị thông tin, không có form đăng ký.</p>
            )}
          </section>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
          <div className={styles.actions}>
            <p className={styles.hint}>
              Bấm Tạo để đăng sự kiện lên website với cả hai ngôn ngữ.
            </p>
            <button
              className={styles.primary}
              disabled={saving || Boolean(created)}
              type="submit"
            >
              <CalendarDays size={18} />
              {saving ? "Đang tạo…" : "Tạo"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function EventList() {
  const [listing, setListing] = useState<Listing>();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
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
            title: "The Next Move · Info Session",
            enTitle: "Postgraduate Info Session",
            path: "/admissions/the-next-move",
            authorName: null,
            publishedAt: null,
            registrationCount: null,
            registrationEnabled: true,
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
  function exportSelected() {
    const file = createXlsx(
      [
        {
          values: [
            "Tên sự kiện",
            "Tên tiếng Anh",
            "Người đăng",
            "Ngày đăng",
            "Đăng ký",
            "Đường dẫn",
          ],
          style: 2,
        },
        ...selected.map((row) => ({
          values: [
            row.title,
            row.enTitle,
            row.authorName || "Chưa ghi nhận",
            row.publishedAt ? displayDate(row.publishedAt) : "Chưa ghi nhận",
            row.registrationCount ?? "",
            `${website}/vi${row.path}`,
          ],
        })),
      ],
      {
        name: "Sự kiện",
        frozenRows: 1,
        mergeTitle: false,
        widths: [50, 50, 28, 24, 16, 60],
      },
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Danh-sach-su-kien.xlsx";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (active)
    return (
      <Registrations
        key={active}
        id={active}
        onBack={() => setActive(undefined)}
      />
    );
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
                <button type="button" onClick={exportSelected}>
                  <Download size={16} />
                  Xuất danh sách đã chọn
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
                      <span className={styles.publicBadge}>
                        <Check size={16} aria-hidden="true" />
                        Công khai
                      </span>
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
                          <Link
                            className={styles.registrationAction}
                            href="/admin/event-registrations"
                            title="Danh sách đăng ký"
                            aria-label={`Xem đăng ký ${row.title}`}
                          >
                            <ClipboardList size={18} />
                          </Link>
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
                    <td colSpan={8} className={styles.emptyList}>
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
  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <h1>Danh sách đăng ký</h1>
        <button onClick={onBack}>Về danh sách sự kiện</button>
      </header>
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
