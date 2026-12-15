"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  RefreshCw,
  Users,
} from "lucide-react";
import { cmsPath } from "@/lib/cms-path";
import { createXlsx } from "@/lib/create-xlsx";
import { adminApi, displayDate } from "./api";
import {
  collectEnglishExportEntries,
  englishRegistrationExport,
  loadEnglishExportImages,
  englishKindLabels as labels,
  englishFileLabels,
  type EnglishExportEntry,
} from "./english-registration-export";
import styles from "./english-workspace.module.css";
const filePath = (id: string) =>
  cmsPath(`/api/admin/english-registrations/file/${id}`);

export function EnglishWorkspace() {
  const [items, setItems] = useState<EnglishExportEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [progress, setProgress] = useState("");
  const selectAll = useRef<HTMLInputElement>(null);
  const allPageSelected =
    items.length > 0 && items.every((item) => selected.has(item.id));
  useEffect(() => {
    if (selectAll.current)
      selectAll.current.indeterminate =
        !allPageSelected && items.some((item) => selected.has(item.id));
  }, [items, selected, allPageSelected]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });
    adminApi<{ items: EnglishExportEntry[]; total: number }>(
      `english-registrations?page=${page}&limit=30`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Không tải được danh sách.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, retry]);

  async function exportRecords(all: boolean) {
    if (exporting || loading || (!all && !selected.size)) return;
    setExporting(true);
    setExportError("");
    setProgress("Đang tải thông tin hồ sơ…");
    try {
      const entries = await collectEnglishExportEntries(
        all ? undefined : [...selected],
        (page) =>
          adminApi<{
            items: EnglishExportEntry[];
            total: number;
            totalPages: number;
          }>(`english-registrations?page=${page}&limit=100`),
        (ids) =>
          adminApi<{ items: EnglishExportEntry[] }>(
            "english-registrations/export",
            "POST",
            { ids },
          ),
      );
      if (!entries.length) throw new Error("Không có hồ sơ để xuất.");
      const sheet = englishRegistrationExport(
        entries,
        (id) => new URL(filePath(id), window.location.origin).href,
      );
      const images = await loadEnglishExportImages(
        entries,
        filePath,
        (done, total) =>
          setProgress(`Đang tải ảnh và minh chứng: ${done}/${total}…`),
      );
      setProgress("Đang tạo file Excel…");
      const workbook = createXlsx(
        [
          { values: sheet.headers, style: 2, height: 32 },
          ...sheet.rows.map((values) => ({ values, style: 3, height: 150 })),
        ],
        {
          name: "Tiếng Anh đầu vào",
          frozenRows: 1,
          mergeTitle: false,
          widths: sheet.widths,
          vndColumn: sheet.vndColumn,
          hyperlinkColumns: sheet.hyperlinkColumns,
          images,
        },
      );
      const url = URL.createObjectURL(workbook);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Danh sách đăng ký tiếng Anh đầu vào.xlsx";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setProgress(
        `Đã xuất ${entries.length} hồ sơ, kèm ${images.length} ảnh trong Excel.`,
      );
    } catch (error) {
      setProgress("");
      setExportError(
        error instanceof Error
          ? error.message
          : "Không thể xuất đầy đủ hồ sơ. Vui lòng thử lại.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>QUẢN LÝ ĐĂNG KÝ</span>
          <h1>Tiếng Anh đầu vào</h1>
          <p>Theo dõi hồ sơ, ảnh thẻ và minh chứng thanh toán.</p>
        </div>
        <div className={styles.listActions}>
          <button
            className={styles.outline}
            disabled={loading || exporting || !selected.size}
            onClick={() => void exportRecords(false)}
          >
            <Download size={16} /> Xuất đã chọn ({selected.size})
          </button>
          <button
            className={styles.export}
            disabled={loading || exporting || !total}
            onClick={() => void exportRecords(true)}
          >
            <Download size={16} /> Xuất tất cả kèm ảnh
          </button>
          <button
            className={styles.refresh}
            onClick={() => setRetry((value) => value + 1)}
            disabled={loading || exporting}
          >
            <RefreshCw size={16} /> Tải lại
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {exportError && <p role="alert">{exportError}</p>}
      {progress && <p role="status">{progress}</p>}
      {loading ? (
        <p role="status">Đang tải hồ sơ…</p>
      ) : (
        !error && (
          <>
            <div className={styles.overview}>
              <div>
                <span className={styles.statIcon}>
                  <Users size={20} />
                </span>
                <div>
                  <span>Tổng hồ sơ</span>
                  <strong>{total}</strong>
                </div>
              </div>
              <div>
                <span className={styles.statIcon}>
                  <FileText size={20} />
                </span>
                <div>
                  <span>Đã chọn để xuất</span>
                  <strong>{selected.size}</strong>
                </div>
              </div>
            </div>
            <div className={styles.listPanel}>
              <div className={styles.listHeading}>
                <h2>
                  Danh sách hồ sơ <span>{total}</span>
                </h2>
                <span>
                  Trang {page} / {Math.max(1, Math.ceil(total / 30))}
                </span>
              </div>
              {!items.length && (
                <div className={styles.empty}>
                  <FileText size={32} />
                  <p>Chưa có hồ sơ đăng ký.</p>
                </div>
              )}
              {items.length > 0 && (
                <label className={styles.selection}>
                  <input
                    ref={selectAll}
                    type="checkbox"
                    checked={allPageSelected}
                    disabled={exporting}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setSelected((old) => {
                        const next = new Set(old);
                        for (const item of items) {
                          if (checked) next.add(item.id);
                          else next.delete(item.id);
                        }
                        return next;
                      });
                    }}
                  />{" "}
                  Chọn tất cả trên trang này
                </label>
              )}
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.record} ${selected.has(item.id) ? styles.selectedRecord : ""}`}
                >
                  <label className={styles.recordSelection}>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      disabled={exporting}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected((old) => {
                          const next = new Set(old);
                          if (checked) next.add(item.id);
                          else next.delete(item.id);
                          return next;
                        });
                      }}
                    />{" "}
                    <span className={styles.srOnly}>
                      Chọn hồ sơ {item.fullName}
                    </span>
                  </label>
                  <details>
                    <summary className={styles.recordSummary}>
                      <span className={styles.applicant}>
                        <span className={styles.avatar} aria-hidden="true">
                          {item.fullName
                            .trim()
                            .split(/\s+/)
                            .slice(-2)
                            .map((part) => part[0])
                            .join("")}
                        </span>
                        <span>
                          <strong>{item.fullName}</strong>
                          <span className={styles.contact}>
                            {item.phone} · {item.email}
                          </span>
                        </span>
                      </span>
                      <span className={styles.registrationMeta}>
                        <span className={styles.kindBadge}>
                          {labels[item.kind] ?? item.kind}
                        </span>
                        <time dateTime={item.createdAt}>
                          {displayDate(item.createdAt)}
                        </time>
                      </span>
                      <span className={styles.paymentMeta}>
                        <strong>{item.amount.toLocaleString("vi-VN")}đ</strong>
                        <span className={styles.paymentBadge}>
                          {item.details.paymentStatus === "PENDING_REVIEW"
                            ? "Chờ đối soát"
                            : String(item.details.paymentStatus ?? "—")}
                        </span>
                      </span>
                      <span className={styles.expand}>
                        <span>Xem hồ sơ</span>
                        <ChevronDown size={16} />
                      </span>
                    </summary>
                    <div className={styles.recordBody}>
                      <h3>Thông tin đăng ký</h3>
                      <dl className={styles.details}>
                        {Object.entries({
                          "Mã hồ sơ": item.id,
                          "Ngày sinh": item.details.birthDate,
                          "Nơi sinh": item.details.birthplace,
                          "Giới tính": item.details.gender,
                          "Loại giấy tờ":
                            item.details.documentType === "passport"
                              ? "Hộ chiếu"
                              : "CCCD",
                          "Số giấy tờ": item.citizenId,
                          "Ngày cấp": item.details.identityIssuedDate,
                          "Nơi cấp": item.details.identityIssuedAt,
                          "Điện thoại": item.phone,
                          Email: item.email,
                          "Số tiền": `${item.amount.toLocaleString("vi-VN")}đ`,
                          "Nội dung chuyển khoản": item.reference,
                          "Thanh toán":
                            item.details.paymentStatus === "PENDING_REVIEW"
                              ? "Chờ đối soát"
                              : item.details.paymentStatus,
                          "Thời điểm xác nhận":
                            typeof item.details.consentAt === "string"
                              ? displayDate(item.details.consentAt)
                              : "",
                        }).map(([label, value]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>{String(value ?? "—")}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className={styles.previews}>
                        {item.attachments
                          .filter((file) =>
                            file.mediaType?.startsWith("image/"),
                          )
                          .map((file) => (
                            <figure key={file.id}>
                              <a href={filePath(file.id)} download>
                                <Image
                                  src={`${filePath(file.id)}?preview=1`}
                                  alt={`${englishFileLabels[file.field] ?? file.field} của ${item.fullName}`}
                                  width={210}
                                  height={180}
                                  unoptimized
                                  loading="lazy"
                                />
                              </a>
                              <figcaption>
                                {englishFileLabels[file.field] ?? file.field}
                              </figcaption>
                            </figure>
                          ))}
                      </div>
                      <ul className={styles.files}>
                        {item.attachments.map((file) => (
                          <li key={file.id}>
                            <a
                              href={cmsPath(
                                `/api/admin/english-registrations/file/${file.id}`,
                              )}
                              download
                            >
                              {file.field === "portrait"
                                ? "Ảnh thẻ"
                                : "Minh chứng thanh toán"}
                              : {file.filename}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </div>
              ))}
              <div className={styles.pagination}>
                <span>
                  {items.length
                    ? `Hiển thị ${(page - 1) * 30 + 1}–${(page - 1) * 30 + items.length} trong ${total} hồ sơ`
                    : "0 hồ sơ"}
                </span>
                <div>
                  <button
                    className={styles.refresh}
                    disabled={page === 1 || exporting}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    <ChevronLeft size={16} /> Trước
                  </button>
                  <button
                    className={styles.refresh}
                    disabled={page * 30 >= total || exporting}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Sau <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </section>
  );
}
