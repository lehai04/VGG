"use client";
import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  CalendarDays,
  CircleCheck,
  GraduationCap,
  Layers,
  Palette,
  PencilLine,
  Presentation,
  Users,
  Check,
  Copy,
  Eye,
  FileText,
  ImagePlus,
  LayoutTemplate,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { EventFormSurface } from "../../../../shared/event-form/EventFormSurface";
import {
  getDesign,
  plainText,
  type EventDefinition,
  type FormField,
  type FormSection,
} from "../../../../shared/event-form/types";
import { useUnsavedChanges } from "@/components/cms-next/useUnsavedChanges";
import { cmsPath } from "@/lib/cms-path";
import { cmsFetch } from "@/lib/cms-fetch";
import { adminApi } from "./api";
import { EventRichTextEditor } from "./EventRichTextEditor";
import {
  applyFormTemplate,
  formTemplates,
  newEventDefinition,
} from "./event-form-templates";
import styles from "./event-builder.module.css";

const uid = () => crypto.randomUUID();
const templateIcons = {
  blank: Blocks,
  "next-move": GraduationCap,
  workshop: Presentation,
  community: Users,
};
const questionTypes: [FormField["type"], string, string][] = [
  ["single", "Lựa chọn", "Chọn một đáp án"],
  ["text", "Văn bản", "Trả lời ngắn"],
  ["textarea", "Văn bản dài", "Trả lời nhiều dòng"],
  ["multiple", "Nhiều lựa chọn", "Chọn nhiều đáp án"],
  ["select", "Danh sách", "Danh sách thả xuống"],
  ["email", "Email", "Địa chỉ email"],
  ["tel", "Điện thoại", "Số liên hệ"],
  ["number", "Số", "Giá trị số"],
  ["date", "Ngày", "Chọn ngày tháng năm"],
  ["rating", "Đánh giá", "Thang điểm từ 1 đến 5"],
];
const isChoice = (type: string) =>
  ["single", "multiple", "select"].includes(type);
const website = (
  process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/vi"
)
  .replace(/\/$/, "")
  .replace(/\/(vi|en)$/, "");

export function EventCreator() {
  const [form, setForm] = useState<EventDefinition>(newEventDefinition);
  const [tab, setTab] = useState<"content" | "builder" | "preview">("builder");
  const [locale, setLocale] = useState<"vi" | "en">("vi");
  const [mobile, setMobile] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState<string>();
  const submitting = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const design = getDesign(form);
  const selectedTemplate = form.fields.some((f) => f.id === "programme")
    ? "next-move"
    : form.fields.some((f) => f.id === "organization")
      ? "workshop"
      : form.fields.some((f) => f.id === "expectation")
        ? "community"
        : "blank";
  useUnsavedChanges(dirty);
  function update(patch: Partial<EventDefinition>) {
    setForm((current) => ({ ...current, ...patch }));
    setDirty(true);
    setError("");
  }
  function updateDesign(patch: Partial<typeof design>) {
    update({ formDesign: { ...design, ...patch } });
  }
  function updateSection(id: string, patch: Partial<FormSection>) {
    updateDesign({
      sections: design.sections.map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    });
  }
  function updateField(id: string, patch: Partial<FormField>) {
    update({
      fields: form.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  }
  function updateSession(
    id: string,
    patch: Partial<EventDefinition["sessions"][number]>,
  ) {
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) =>
        session.id === id ? { ...session, ...patch } : session,
      ),
    }));
    setDirty(true);
    setError("");
  }
  function moveSection(index: number, direction: number) {
    const sections = [...design.sections];
    [sections[index], sections[index + direction]] = [
      sections[index + direction],
      sections[index],
    ];
    updateDesign({ sections });
  }
  function addSection() {
    const id = uid();
    const count = design.sections.length + 1;
    updateDesign({
      sections: [
        ...design.sections,
        {
          id,
          title: `Section ${count}`,
          enTitle: `Section ${count}`,
          descriptionHtml: "",
          enDescriptionHtml: "",
          showSessions: false,
        },
      ],
    });
  }
  function addQuestion(sectionId: string, type: FormField["type"]) {
    update({
      fields: [
        ...form.fields,
        {
          id: uid(),
          type,
          sectionId,
          label: "Câu hỏi mới",
          enLabel: "New question",
          required: false,
          width: "full",
          options: isChoice(type)
            ? [
                { id: uid(), label: "Lựa chọn 1", enLabel: "Option 1" },
                { id: uid(), label: "Lựa chọn 2", enLabel: "Option 2" },
              ]
            : [],
        },
      ],
    });
  }
  function moveQuestion(field: FormField, direction: number) {
    const inSection = form.fields.filter(
      (f) => f.sectionId === field.sectionId,
    );
    const index = inSection.findIndex((f) => f.id === field.id);
    const other = inSection[index + direction];
    if (!other) return;
    const fields = [...form.fields];
    const a = fields.findIndex((f) => f.id === field.id);
    const b = fields.findIndex((f) => f.id === other.id);
    [fields[a], fields[b]] = [fields[b], fields[a]];
    update({ fields });
  }
  function template(id: string) {
    if (
      dirty &&
      form.fields.length &&
      !window.confirm(
        "Thay cấu trúc câu hỏi bằng mẫu đã chọn? Nội dung mô tả, lịch và liên hệ được giữ lại.",
      )
    )
      return;
    const next = applyFormTemplate(id);
    next.formDesign.support = design.support;
    update(next);
    setTab("builder");
    setNotice(
      "Đã áp dụng mẫu. Bạn có thể sửa từng section và câu hỏi, kể cả nội dung tiếng Anh.",
    );
  }
  async function uploadImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !/^image\/(jpeg|png|webp|gif)$/.test(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError("Chọn ảnh JPG, PNG, WebP hoặc GIF, tối đa 10 MB.");
      e.target.value = "";
      return;
    }
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await cmsFetch("/api/cms/upload-image", {
        method: "POST",
        body,
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message || "Không thể tải ảnh.");
      setForm((current) => {
        const d = getDesign(current);
        return {
          ...current,
          formDesign: {
            ...d,
            support: { ...d.support, imageUrl: payload.data.url },
          },
        };
      });
      setDirty(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải ảnh.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }
  async function create() {
    if (submitting.current || uploading || created) return;
    if (
      !form.title.trim() ||
      !form.enTitle.trim() ||
      !plainText(form.description) ||
      !plainText(form.enDescription)
    ) {
      setError(
        "Nhập tên và nội dung mô tả cho cả tiếng Việt và tiếng Anh trong tab Nội dung & lịch.",
      );
      setTab("content");
      return;
    }
    if (
      design.showSessionSelection &&
      form.sessions.some(
        (s) =>
          !s.date ||
          !s.startTime ||
          !s.location.trim() ||
          !s.enLocation.trim() ||
          (s.endTime && s.endTime <= s.startTime),
      )
    ) {
      setError(
        "Kiểm tra ngày, giờ, địa điểm Việt/Anh của từng buổi. Giờ kết thúc phải sau giờ bắt đầu.",
      );
      setTab("content");
      return;
    }
    if (
      form.registrationEnabled &&
      (!form.fields.length ||
        form.fields.some(
          (f) =>
            !f.label.trim() ||
            !f.enLabel.trim() ||
            (isChoice(f.type) &&
              (f.options.length < 2 ||
                f.options.some((o) => !o.label.trim() || !o.enLabel.trim()))),
        ) ||
        design.sections.some((s) => !s.title.trim() || !s.enTitle.trim()))
    ) {
      setError(
        "Form cần ít nhất một câu hỏi. Nhập đủ nhãn section, câu hỏi và đáp án Việt/Anh; câu hỏi lựa chọn cần ít nhất hai đáp án.",
      );
      setTab("builder");
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const { item } = await adminApi<{ item: { id: string } }>(
        "events",
        "POST",
        {
          ...form,
          formDesign: design,
          sessions: design.showSessionSelection
            ? form.sessions
            : form.sessions.filter(
                (s) =>
                  s.date &&
                  s.startTime &&
                  s.location.trim() &&
                  s.enLocation.trim() &&
                  (!s.endTime || s.endTime > s.startTime),
              ),
          fields: form.registrationEnabled ? form.fields : [],
        },
      );
      setCreated(item.id);
      setDirty(false);
      window.dispatchEvent(new Event("cms:changed"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo sự kiện.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  const lang = (vi: string, en: string) => (locale === "en" ? en : vi);
  const eventInformation = (
    <section className={styles.panel}>
      <h2>{`Thông tin sự kiện · ${locale === "vi" ? "Tiếng Việt" : "English"}`}</h2>
      <div className={styles.two}>
        <label>
          {lang("Trạng thái", "Status")}
          <select
            value={form.isOpen ? "OPEN" : "CLOSED"}
            onChange={(e) => update({ isOpen: e.target.value === "OPEN" })}
          >
            <option value="OPEN">{lang("Đang mở", "Open")}</option>
            <option value="CLOSED">{lang("Đã đóng", "Closed")}</option>
          </select>
        </label>
        <label>
          {lang("Quyền riêng tư", "Visibility")}
          <select
            value={form.visibility}
            onChange={(e) =>
              update({ visibility: e.target.value as "PUBLIC" | "PRIVATE" })
            }
          >
            <option value="PUBLIC">{lang("Công khai", "Public")}</option>
            <option value="PRIVATE">{lang("Riêng tư", "Private")}</option>
          </select>
        </label>
      </div>
      <label>
        {lang("Tên sự kiện", "Event name")}
        <input
          maxLength={250}
          value={lang(form.title, form.enTitle)}
          onChange={(e) =>
            update(
              locale === "vi"
                ? { title: e.target.value }
                : { enTitle: e.target.value },
            )
          }
        />
      </label>
      <div className={styles.fieldLabel}>
        {lang("Nội dung mô tả bên trái", "Left column description")}
      </div>
      <EventRichTextEditor
        key={`description-${locale}`}
        label={lang("Mô tả tiếng Việt", "English description")}
        value={lang(form.description, form.enDescription)}
        onChange={(value) =>
          update(
            locale === "vi" ? { description: value } : { enDescription: value },
          )
        }
      />
      <p className={styles.help}>
        Khối này hiển thị ở cột trái như hình lịch tư vấn. Bạn có thể dùng danh
        sách, màu chữ, đậm, nhạt, nghiêng và gạch chân.
      </p>
    </section>
  );
  const supportInformation = (
    <section className={styles.panel}>
      <h2>
        <Users size={18} />
        {lang("Cần hỗ trợ?", "Need help?")}
      </h2>
      <button
        type="button"
        className={styles.useInstituteContact}
        onClick={() =>
          updateDesign({
            support: {
              ...design.support,
              phone: "0988 48 6869",
              email: "tuyensinh.sdh@vlu.edu.vn",
            },
          })
        }
      >
        Dùng thông tin liên hệ của Viện
      </button>
      <p className={styles.help}>
        Hiển thị ngay dưới nội dung mô tả. Để trống nếu không cần.
      </p>
      <label>
        {lang("Tiêu đề khối", "Support heading")}
        <input
          maxLength={250}
          value={lang(design.support.title, design.support.enTitle)}
          onChange={(e) =>
            updateDesign({
              support: {
                ...design.support,
                [locale === "vi" ? "title" : "enTitle"]: e.target.value,
              },
            })
          }
        />
      </label>
      <div className={styles.two}>
        <label>
          Điện thoại
          <input
            type="tel"
            maxLength={30}
            value={design.support.phone}
            onChange={(e) =>
              updateDesign({
                support: {
                  ...design.support,
                  phone: e.target.value,
                },
              })
            }
          />
        </label>
        <label>
          Email
          <input
            type="email"
            maxLength={254}
            value={design.support.email}
            onChange={(e) =>
              updateDesign({
                support: {
                  ...design.support,
                  email: e.target.value,
                },
              })
            }
          />
        </label>
      </div>
      <EventRichTextEditor
        key={`support-${locale}`}
        compact
        label={lang("Nội dung hỗ trợ", "Support details")}
        value={lang(design.support.bodyHtml, design.support.enBodyHtml)}
        onChange={(value) =>
          updateDesign({
            support: {
              ...design.support,
              [locale === "vi" ? "bodyHtml" : "enBodyHtml"]: value,
            },
          })
        }
      />
      <div className={styles.imageUpload}>
        <input
          type="file"
          ref={fileInput}
          hidden
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => void uploadImage(e)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlus size={17} />
          {uploading ? "Đang tải ảnh…" : "Thêm / thay ảnh (không bắt buộc)"}
        </button>
        {design.support.imageUrl ? (
          <>
            <span>Đã có ảnh đính kèm</span>
            <button
              type="button"
              onClick={() =>
                updateDesign({
                  support: { ...design.support, imageUrl: "" },
                })
              }
            >
              Gỡ ảnh
            </button>
            <label>
              {lang("Mô tả ảnh", "Image description")}
              <input
                maxLength={500}
                value={lang(design.support.imageAlt, design.support.enImageAlt)}
                onChange={(e) =>
                  updateDesign({
                    support: {
                      ...design.support,
                      [locale === "vi" ? "imageAlt" : "enImageAlt"]:
                        e.target.value,
                    },
                  })
                }
              />
            </label>
          </>
        ) : null}
      </div>
    </section>
  );
  const scheduleInformation = (
    <section className={styles.panel}>
      <h2 className={styles.scheduleHeading}>
        <CalendarDays size={18} />
        <input
          type="text"
          aria-label={lang("Tiêu đề khối lịch", "Schedule heading")}
          title={lang(
            "Bấm để sửa tiêu đề khối lịch",
            "Click to edit the schedule heading",
          )}
          placeholder={lang("Nhập tiêu đề", "Enter a heading")}
          maxLength={250}
          value={lang(design.scheduleTitle, design.enScheduleTitle)}
          onChange={(e) =>
            updateDesign(
              locale === "vi"
                ? { scheduleTitle: e.target.value }
                : { enScheduleTitle: e.target.value },
            )
          }
        />
        <PencilLine
          size={15}
          className={styles.headingEditIcon}
          aria-hidden="true"
        />
      </h2>
      <EventRichTextEditor
        key={`schedule-text-${locale}`}
        label={lang("Nội dung lịch tư vấn", "Schedule details")}
        value={lang(design.scheduleHtml, design.enScheduleHtml)}
        onChange={(value) =>
          updateDesign(
            locale === "vi"
              ? { scheduleHtml: value }
              : { enScheduleHtml: value },
          )
        }
      />
      <p className={styles.help}>
        Nhập ngày, giờ, tiêu đề và mô tả theo cách bạn muốn. Nội dung này hiển
        thị ở khối lịch trên trang sự kiện.
      </p>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={design.showSessionSelection}
          onChange={(e) =>
            updateDesign({ showSessionSelection: e.target.checked })
          }
        />
        Cho người đăng ký chọn buổi tham dự
      </label>
      {design.showSessionSelection ? (
        <div className={styles.sessionSelectionSetup}>
          {form.sessions.map((session, index) => (
            <details className={styles.sessionDetails} key={session.id}>
              <summary>
                <span>
                  <strong>
                    {session.date
                      ? session.date.split("-").reverse().join("/")
                      : `Buổi ${index + 1} · Chưa đặt lịch`}
                    {session.startTime ? ` · ${session.startTime}` : ""}
                  </strong>
                  <small>
                    {lang(
                      session.title || "Bấm để thêm ngày, giờ và nội dung",
                      session.enTitle || "Click to add session details",
                    )}
                  </small>
                </span>
                <Plus size={16} />
              </summary>
              <fieldset className={styles.sessionEditor}>
                <legend>Buổi {index + 1}</legend>
                <label>
                  {lang("Tên buổi (không bắt buộc)", "Session name (optional)")}
                  <input
                    maxLength={250}
                    value={lang(session.title || "", session.enTitle || "")}
                    onChange={(e) =>
                      update({
                        sessions: form.sessions.map((s) =>
                          s.id === session.id
                            ? {
                                ...s,
                                [locale === "vi" ? "title" : "enTitle"]:
                                  e.target.value,
                              }
                            : s,
                        ),
                      })
                    }
                  />
                </label>
                <div className={styles.two}>
                  <label>
                    Ngày tổ chức
                    <input
                      type="date"
                      value={session.date}
                      onInput={(e) =>
                        updateSession(session.id, {
                          date: e.currentTarget.value,
                        })
                      }
                      onChange={(e) =>
                        updateSession(session.id, { date: e.target.value })
                      }
                    />
                  </label>
                  <div className={styles.two}>
                    <label>
                      Bắt đầu
                      <input
                        type="time"
                        value={session.startTime}
                        onInput={(e) =>
                          updateSession(session.id, {
                            startTime: e.currentTarget.value,
                          })
                        }
                        onChange={(e) =>
                          updateSession(session.id, {
                            startTime: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      Kết thúc
                      <input
                        type="time"
                        value={session.endTime}
                        onInput={(e) =>
                          updateSession(session.id, {
                            endTime: e.currentTarget.value,
                          })
                        }
                        onChange={(e) =>
                          updateSession(session.id, { endTime: e.target.value })
                        }
                      />
                    </label>
                  </div>
                </div>
                <label>
                  {lang("Địa điểm", "Venue")}
                  <input
                    maxLength={500}
                    value={lang(session.location, session.enLocation)}
                    onChange={(e) =>
                      update({
                        sessions: form.sessions.map((s) =>
                          s.id === session.id
                            ? {
                                ...s,
                                [locale === "vi" ? "location" : "enLocation"]:
                                  e.target.value,
                              }
                            : s,
                        ),
                      })
                    }
                  />
                </label>
                <div className={styles.fieldLabel}>
                  {lang(
                    "Mô tả buổi (không bắt buộc)",
                    "Session summary (optional)",
                  )}
                </div>
                <EventRichTextEditor
                  key={`${session.id}-${locale}`}
                  compact
                  label={`${lang("Mô tả buổi", "Session summary")} ${index + 1}`}
                  value={lang(
                    session.summaryHtml || "",
                    session.enSummaryHtml || "",
                  )}
                  onChange={(value) =>
                    update({
                      sessions: form.sessions.map((s) =>
                        s.id === session.id
                          ? {
                              ...s,
                              [locale === "vi"
                                ? "summaryHtml"
                                : "enSummaryHtml"]: value,
                            }
                          : s,
                      ),
                    })
                  }
                />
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
                  <Trash2 size={15} />
                  Xóa buổi
                </button>
              </fieldset>
            </details>
          ))}
          <button
            type="button"
            disabled={form.sessions.length >= 100}
            onClick={() =>
              update({
                sessions: [
                  ...form.sessions,
                  {
                    id: uid(),
                    date: "",
                    startTime: "",
                    endTime: "",
                    location: "",
                    enLocation: "",
                  },
                ],
              })
            }
          >
            <Plus size={17} />
            Thêm ngày tổ chức / buổi
          </button>
        </div>
      ) : null}
    </section>
  );
  return (
    <section className={styles.builder}>
      <header className={styles.topbar}>
        <div className={styles.pageIdentity}>
          <span className={styles.pageIcon}>
            <CalendarDays size={25} strokeWidth={1.6} />
          </span>
          <div>
            <h1>Tạo sự kiện</h1>
            <p>Thiết lập thông tin và biểu mẫu đăng ký cho sự kiện của bạn</p>
          </div>
        </div>
        <div
          className={styles.headerArt}
          aria-hidden="true"
          style={{
            backgroundImage: `url("${cmsPath("/images/event-builder/campus.webp")}")`,
          }}
        />
        <div className={styles.headerActions}>
          <Link href="/admin/events">Danh sách sự kiện</Link>
          <button
            type="button"
            className={styles.publish}
            disabled={saving || uploading || Boolean(created)}
            onClick={() => void create()}
          >
            {saving ? (
              "Đang tạo…"
            ) : (
              <>
                <Check size={17} />
                Tạo sự kiện
              </>
            )}
          </button>
        </div>
      </header>
      {created ? (
        <div className={styles.success} role="status">
          <strong>Đã tạo và đăng sự kiện.</strong>
          <a
            href={`${website}/vi/news/events/${created}`}
            target="_blank"
            rel="noreferrer"
          >
            Mở bản tiếng Việt ↗
          </a>
          <a
            href={`${website}/en/news/events/${created}`}
            target="_blank"
            rel="noreferrer"
          >
            Open English version ↗
          </a>
          <Link href="/admin/events">Về danh sách</Link>
        </div>
      ) : null}
      <div className={styles.editorBar}>
        <nav aria-label="Chế độ dựng form">
          {[
            ["content", "Nội dung & lịch", FileText],
            ["builder", "Dựng biểu mẫu", LayoutTemplate],
            ["preview", "Xem trước", Eye],
          ].map(([key, title, Icon]) => {
            const TabIcon = Icon as typeof Eye;
            return (
              <button
                key={String(key)}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key as typeof tab)}
              >
                <TabIcon size={17} />
                {String(title)}
              </button>
            );
          })}
        </nav>
        <div className={styles.headerActions}>
          <select
            aria-label="Ngôn ngữ chỉnh sửa"
            value={locale}
            onChange={(e) => setLocale(e.target.value as "vi" | "en")}
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
          {tab === "preview" ? (
            <>
              <button
                type="button"
                aria-label="Xem trên máy tính"
                aria-pressed={!mobile}
                onClick={() => setMobile(false)}
              >
                <Monitor size={18} />
              </button>
              <button
                type="button"
                aria-label="Xem trên điện thoại"
                aria-pressed={mobile}
                onClick={() => setMobile(true)}
              >
                <Smartphone size={18} />
              </button>
            </>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className={styles.notice} role="status">
          {notice}
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </p>
      ) : null}
      {tab === "preview" ? (
        <div
          className={`${styles.previewContainer} ${mobile ? styles.mobilePreview : ""}`}
        >
          <EventFormSurface
            key={locale}
            event={form}
            locale={locale}
            availableSessionIds={form.sessions.map((s) => s.id)}
            preview
            onSubmit={(e) => {
              e.preventDefault();
              setNotice(
                "Đây là bản xem trước. Câu trả lời chưa được gửi hoặc lưu.",
              );
            }}
          />
        </div>
      ) : (
        <fieldset
          disabled={saving || Boolean(created)}
          inert={saving || Boolean(created)}
          className={styles.editorBody}
        >
          {tab === "content" ? (
            <div className={styles.contentGrid}>
              <div>
                {eventInformation}
                {supportInformation}
              </div>
              {scheduleInformation}
            </div>
          ) : (
            <>
              <section className={styles.templatePanel}>
                <h2>Bắt đầu từ mẫu hoặc tự tạo</h2>
                <div className={styles.templates}>
                  {formTemplates.map((item) => {
                    const Icon = templateIcons[item.id];
                    const selected = selectedTemplate === item.id;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        data-theme={item.id === "blank" ? "rose" : item.theme}
                        aria-pressed={selected}
                        onClick={() => template(item.id)}
                      >
                        <span className={styles.templateSwatch}>
                          <Icon size={27} strokeWidth={1.6} />
                        </span>
                        {selected ? (
                          <CircleCheck
                            className={styles.templateSelected}
                            size={19}
                            fill="currentColor"
                            aria-hidden="true"
                          />
                        ) : null}
                        <strong>{item.title}</strong>
                        <small>{item.description}</small>
                      </button>
                    );
                  })}
                </div>
              </section>
              <div className={styles.formSettings}>
                <label className={styles.registrationSwitch}>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={form.registrationEnabled}
                    onChange={(e) =>
                      update({ registrationEnabled: e.target.checked })
                    }
                  />
                  <span>
                    <strong>Đăng ký tham dự</strong>
                    <small>Cho phép người dùng đăng ký tham dự sự kiện</small>
                  </span>
                </label>
                <div className={styles.settingGroup}>
                  <Monitor size={20} strokeWidth={1.6} />
                  <label>
                    Giao diện
                    <select
                      value={design.theme}
                      onChange={(e) =>
                        updateDesign({
                          theme: e.target.value as typeof design.theme,
                        })
                      }
                    >
                      <option value="rose">Hồng · Văn Lang</option>
                      <option value="ocean">Xanh dương</option>
                      <option value="forest">Xanh lá</option>
                      <option value="minimal">Tối giản</option>
                    </select>
                  </label>
                </div>
                <div className={styles.settingGroup}>
                  <Palette size={20} strokeWidth={1.6} />
                  <label>
                    Màu chủ đạo
                    <input
                      type="color"
                      value={design.accentColor}
                      onChange={(e) =>
                        updateDesign({ accentColor: e.target.value })
                      }
                    />
                  </label>
                </div>
              </div>
              <div className={styles.builderColumns}>
                <aside
                  className={styles.builderSidebar}
                  aria-label="Mô tả, lịch và hỗ trợ sự kiện"
                >
                  {scheduleInformation}
                  {supportInformation}
                  <details className={styles.sidebarDetails}>
                    <summary>Thông tin và mô tả sự kiện</summary>
                    {eventInformation}
                  </details>
                </aside>
                <div className={styles.builderMain}>
                  {form.registrationEnabled ? (
                    <div
                      className={styles.formCanvas}
                      style={{ borderTopColor: design.accentColor }}
                    >
                      <section
                        className={`${styles.panel} ${styles.formInformation}`}
                      >
                        <h2>
                          <FileText size={19} strokeWidth={1.7} />
                          Thông tin biểu mẫu
                        </h2>
                        <div className={styles.fieldRow}>
                          <div className={styles.fieldLabel}>
                            {lang("Tiêu đề biểu mẫu", "Form title")}{" "}
                            <span className={styles.required}>*</span>
                          </div>
                          <EventRichTextEditor
                            key={`form-title-${locale}`}
                            compact
                            label="Tiêu đề biểu mẫu"
                            value={lang(design.titleHtml, design.enTitleHtml)}
                            onChange={(value) =>
                              updateDesign(
                                locale === "vi"
                                  ? { titleHtml: value }
                                  : { enTitleHtml: value },
                              )
                            }
                          />
                        </div>
                        <div
                          className={`${styles.fieldRow} ${styles.introductionRow}`}
                        >
                          <div className={styles.fieldLabel}>
                            {lang(
                              "Lời giới thiệu / hướng dẫn",
                              "Form introduction / instructions",
                            )}
                          </div>
                          <EventRichTextEditor
                            key={`form-intro-${locale}`}
                            compact
                            label="Hướng dẫn biểu mẫu"
                            value={lang(
                              design.introductionHtml,
                              design.enIntroductionHtml,
                            )}
                            onChange={(value) =>
                              updateDesign(
                                locale === "vi"
                                  ? { introductionHtml: value }
                                  : { enIntroductionHtml: value },
                              )
                            }
                          />
                        </div>
                      </section>
                      {design.sections.map((section, index) => (
                        <section
                          className={`${styles.panel} ${styles.sectionCard}`}
                          key={section.id}
                        >
                          <div className={styles.sectionTop}>
                            <span>
                              <Layers size={18} strokeWidth={1.7} />
                              SECTION {index + 1}
                            </span>
                            <div className={styles.iconActions}>
                              <button
                                type="button"
                                disabled={index === 0}
                                aria-label={`Đưa section ${index + 1} lên`}
                                onClick={() => moveSection(index, -1)}
                              >
                                <ArrowUp size={16} />
                              </button>
                              <button
                                type="button"
                                disabled={index === design.sections.length - 1}
                                aria-label={`Đưa section ${index + 1} xuống`}
                                onClick={() => moveSection(index, 1)}
                              >
                                <ArrowDown size={16} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Nhân bản section ${index + 1}`}
                                disabled={
                                  design.sections.length >= 30 ||
                                  form.fields.length +
                                    form.fields.filter(
                                      (f) => f.sectionId === section.id,
                                    ).length >
                                    50
                                }
                                onClick={() => {
                                  const id = uid();
                                  const sections = [...design.sections];
                                  sections.splice(index + 1, 0, {
                                    ...section,
                                    id,
                                    showSessions: false,
                                  });
                                  update({
                                    formDesign: { ...design, sections },
                                    fields: [
                                      ...form.fields,
                                      ...form.fields
                                        .filter(
                                          (f) => f.sectionId === section.id,
                                        )
                                        .map((f) => ({
                                          ...f,
                                          id: uid(),
                                          sectionId: id,
                                        })),
                                    ],
                                  });
                                }}
                              >
                                <Copy size={16} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Xóa section ${index + 1}`}
                                onClick={() => {
                                  const fields = form.fields.filter(
                                    (f) => f.sectionId !== section.id,
                                  );
                                  if (
                                    fields.length !== form.fields.length &&
                                    !window.confirm(
                                      "Xóa section này và các câu hỏi bên trong?",
                                    )
                                  )
                                    return;
                                  update({
                                    fields,
                                    formDesign: {
                                      ...design,
                                      sections: design.sections.filter(
                                        (s) => s.id !== section.id,
                                      ),
                                    },
                                  });
                                }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                          <div className={styles.fieldRow}>
                            <div className={styles.fieldLabel}>
                              {lang("Tiêu đề section", "Section title")}{" "}
                              <span className={styles.required}>*</span>
                            </div>
                            <EventRichTextEditor
                              key={`section-title-${section.id}-${locale}`}
                              compact
                              label={`Tiêu đề section ${index + 1}`}
                              value={lang(
                                section.titleHtml || section.title,
                                section.enTitleHtml || section.enTitle,
                              )}
                              onChange={(value) =>
                                updateSection(
                                  section.id,
                                  locale === "vi"
                                    ? {
                                        title: plainText(value),
                                        titleHtml: value,
                                      }
                                    : {
                                        enTitle: plainText(value),
                                        enTitleHtml: value,
                                      },
                                )
                              }
                            />
                          </div>
                          <div className={styles.fieldRow}>
                            <div className={styles.fieldLabel}>
                              {lang("Mô tả section", "Section description")}
                            </div>
                            <EventRichTextEditor
                              key={`section-desc-${section.id}-${locale}`}
                              compact
                              label={`Mô tả section ${index + 1}`}
                              value={lang(
                                section.descriptionHtml,
                                section.enDescriptionHtml,
                              )}
                              onChange={(value) =>
                                updateSection(
                                  section.id,
                                  locale === "vi"
                                    ? { descriptionHtml: value }
                                    : { enDescriptionHtml: value },
                                )
                              }
                            />
                          </div>
                          {form.fields
                            .filter((f) => f.sectionId === section.id)
                            .map((field, fieldIndex, sectionFields) => (
                              <article
                                className={styles.questionCard}
                                key={field.id}
                              >
                                <div className={styles.questionTop}>
                                  <span>Câu hỏi {fieldIndex + 1}</span>
                                  <select
                                    aria-label="Loại câu trả lời"
                                    value={field.type}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        type: e.target
                                          .value as FormField["type"],
                                        options: isChoice(e.target.value)
                                          ? field.options.length
                                            ? field.options
                                            : [
                                                {
                                                  id: uid(),
                                                  label: "Lựa chọn 1",
                                                  enLabel: "Option 1",
                                                },
                                                {
                                                  id: uid(),
                                                  label: "Lựa chọn 2",
                                                  enLabel: "Option 2",
                                                },
                                              ]
                                          : [],
                                      })
                                    }
                                  >
                                    {questionTypes.map(([type, title]) => (
                                      <option key={type} value={type}>
                                        {title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <EventRichTextEditor
                                  key={`q-${field.id}-${locale}`}
                                  compact
                                  label={`Nhãn câu hỏi ${fieldIndex + 1}`}
                                  value={lang(
                                    field.labelHtml || field.label,
                                    field.enLabelHtml || field.enLabel,
                                  )}
                                  onChange={(value) =>
                                    updateField(
                                      field.id,
                                      locale === "vi"
                                        ? {
                                            label: plainText(value),
                                            labelHtml: value,
                                          }
                                        : {
                                            enLabel: plainText(value),
                                            enLabelHtml: value,
                                          },
                                    )
                                  }
                                />
                                {isChoice(field.type) ? (
                                  <div className={styles.optionList}>
                                    {field.options.map((o, oi) => (
                                      <div className={styles.option} key={o.id}>
                                        <span>
                                          {field.type === "multiple"
                                            ? "□"
                                            : "○"}
                                        </span>
                                        <input
                                          aria-label={`${lang("Đáp án", "Option")} ${oi + 1}`}
                                          maxLength={250}
                                          value={lang(o.label, o.enLabel)}
                                          onChange={(e) =>
                                            updateField(field.id, {
                                              options: field.options.map(
                                                (option) =>
                                                  option.id === o.id
                                                    ? {
                                                        ...option,
                                                        [locale === "vi"
                                                          ? "label"
                                                          : "enLabel"]:
                                                          e.target.value,
                                                      }
                                                    : option,
                                              ),
                                            })
                                          }
                                        />
                                        <button
                                          type="button"
                                          aria-label={`Xóa đáp án ${oi + 1}`}
                                          onClick={() =>
                                            updateField(field.id, {
                                              options: field.options.filter(
                                                (option) => option.id !== o.id,
                                              ),
                                            })
                                          }
                                        >
                                          <Trash2 size={15} />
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
                                            {
                                              id: uid(),
                                              label: "Lựa chọn mới",
                                              enLabel: "New option",
                                            },
                                          ],
                                        })
                                      }
                                    >
                                      <Plus size={15} />
                                      Thêm đáp án
                                    </button>
                                  </div>
                                ) : (
                                  <div className={styles.answerPlaceholder}>
                                    {field.type === "rating"
                                      ? "① ② ③ ④ ⑤"
                                      : questionTypes.find(
                                          ([type]) => type === field.type,
                                        )?.[2]}
                                  </div>
                                )}
                                <div className={styles.questionFooter}>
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
                                    Bắt buộc
                                  </label>
                                  <label>
                                    Bố cục
                                    <select
                                      value={field.width || "full"}
                                      onChange={(e) =>
                                        updateField(field.id, {
                                          width: e.target.value as
                                            "full" | "half",
                                        })
                                      }
                                    >
                                      <option value="full">Toàn dòng</option>
                                      <option value="half">Nửa dòng</option>
                                    </select>
                                  </label>
                                  <label>
                                    Chuyển section
                                    <select
                                      value={field.sectionId}
                                      onChange={(e) =>
                                        updateField(field.id, {
                                          sectionId: e.target.value,
                                        })
                                      }
                                    >
                                      {design.sections.map((s) => (
                                        <option key={s.id} value={s.id}>
                                          {lang(s.title, s.enTitle)}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <div className={styles.iconActions}>
                                    <button
                                      type="button"
                                      disabled={fieldIndex === 0}
                                      aria-label="Đưa câu hỏi lên"
                                      onClick={() => moveQuestion(field, -1)}
                                    >
                                      <ArrowUp size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        fieldIndex === sectionFields.length - 1
                                      }
                                      aria-label="Đưa câu hỏi xuống"
                                      onClick={() => moveQuestion(field, 1)}
                                    >
                                      <ArrowDown size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={form.fields.length >= 50}
                                      aria-label="Nhân bản câu hỏi"
                                      onClick={() => {
                                        const fields = [...form.fields];
                                        fields.splice(
                                          fields.findIndex(
                                            (f) => f.id === field.id,
                                          ) + 1,
                                          0,
                                          { ...field, id: uid() },
                                        );
                                        update({ fields });
                                      }}
                                    >
                                      <Copy size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Xóa câu hỏi"
                                      onClick={() =>
                                        update({
                                          fields: form.fields.filter(
                                            (f) => f.id !== field.id,
                                          ),
                                        })
                                      }
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </div>
                              </article>
                            ))}
                          <label className={styles.check}>
                            <input
                              type="checkbox"
                              checked={
                                design.showSessionSelection &&
                                section.showSessions
                              }
                              onChange={(e) =>
                                updateDesign({
                                  showSessionSelection: e.target.checked
                                    ? true
                                    : design.showSessionSelection,
                                  sections: design.sections.map((s) => ({
                                    ...s,
                                    showSessions:
                                      s.id === section.id
                                        ? e.target.checked
                                        : false,
                                  })),
                                })
                              }
                            />
                            Đặt khối chọn buổi tham dự trong section này
                          </label>
                          {design.showSessionSelection &&
                          section.showSessions ? (
                            <div className={styles.schedulePlaceholder}>
                              {form.sessions.map((s, i) => (
                                <span key={s.id}>
                                  □ Buổi {i + 1} · {s.date || "Chưa chọn ngày"}{" "}
                                  · {s.startTime || "--:--"}
                                </span>
                              ))}
                            </div>
                          ) : null}
                          <details className={styles.addQuestion}>
                            <summary>
                              <Plus size={17} />
                              Thêm câu hỏi
                            </summary>
                            <div className={styles.questionPalette}>
                              {questionTypes.map(([type, title, subtitle]) => (
                                <button
                                  key={type}
                                  type="button"
                                  disabled={form.fields.length >= 50}
                                  onClick={() => addQuestion(section.id, type)}
                                >
                                  <strong>{title}</strong>
                                  <small>{subtitle}</small>
                                </button>
                              ))}
                            </div>
                          </details>
                        </section>
                      ))}
                      <button
                        className={styles.addSection}
                        type="button"
                        disabled={design.sections.length >= 30}
                        onClick={addSection}
                      >
                        <Plus size={18} />
                        Thêm section / mục
                      </button>
                      <p className={styles.help}>
                        Khối đồng ý sử dụng thông tin và nút Gửi đăng ký được
                        thêm tự động ở cuối form.
                      </p>
                    </div>
                  ) : (
                    <div className={styles.panel}>
                      Sự kiện chỉ hiển thị nội dung, lịch và liên hệ hỗ trợ.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </fieldset>
      )}
    </section>
  );
}
