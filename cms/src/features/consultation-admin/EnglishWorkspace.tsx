"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw } from "lucide-react";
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
import styles from "./knowledge-workspace.module.css";
import englishStyles from "./english-workspace.module.css";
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
          <h1>Đăng ký tiếng Anh đầu vào</h1>
          <p>Quản lý hồ sơ ôn / thi, ảnh thẻ, minh chứng và xuất Excel đầy đủ.</p>
        </div>
        <div className={styles.listActions}>
          <button
            className={styles.export}
            disabled={loading || exporting || !selected.size}
            onClick={() => void exportRecords(false)}
          >
            <Download size={16} /> Xuất Excel đã chọn ({selected.size})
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
            <p>
              {total} hồ sơ · Trang {page} /{" "}
              {Math.max(1, Math.ceil(total / 30))}
            </p>
            {!items.length && <p>Chưa có hồ sơ đăng ký.</p>}
            {items.length > 0 && (
              <label className={englishStyles.selection}>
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
                Chọn tất cả hồ sơ trên trang này
              </label>
            )}
            {items.map((item) => (
              <div
                key={item.id}
                className={styles.card}
                style={{ marginTop: 14 }}
              >
                <label className={englishStyles.selection}>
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
                  Chọn hồ sơ {item.fullName}
                </label>
                <details>
                  <summary style={{ cursor: "pointer", fontWeight: 700 }}>
                    {item.fullName} · {labels[item.kind] ?? item.kind} ·{" "}
                    {displayDate(item.createdAt)}
                  </summary>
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
                  <div className={englishStyles.previews}>
                    {item.attachments
                      .filter((file) => file.mediaType?.startsWith("image/"))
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
                </details>
              </div>
            ))}
            <div className={styles.listActions} style={{ marginTop: 20 }}>
              <button
                className={styles.refresh}
                disabled={page === 1 || exporting}
                onClick={() => setPage((value) => value - 1)}
              >
                Trang trước
              </button>
              <button
                className={styles.refresh}
                disabled={page * 30 >= total || exporting}
                onClick={() => setPage((value) => value + 1)}
              >
                Trang sau
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}
