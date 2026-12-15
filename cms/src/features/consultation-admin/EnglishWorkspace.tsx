"use client";

import { useEffect, useState } from "react";
import { cmsPath } from "@/lib/cms-path";
import { adminApi, displayDate } from "./api";
import styles from "./knowledge-workspace.module.css";

type Entry = {
  id: string;
  fullName: string;
  citizenId: string;
  phone: string;
  email: string;
  kind: string;
  amount: number;
  reference: string;
  createdAt: string;
  details: Record<string, string>;
  attachments: { id: string; field: string; filename: string }[];
};
const labels: Record<string, string> = {
  revision: "Chỉ ôn",
  exam: "Chỉ thi",
  both: "Ôn và thi",
};

export function EnglishWorkspace() {
  const [items, setItems] = useState<Entry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });
    adminApi<{ items: Entry[]; total: number }>(
      `english-registrations?page=${page}&limit=30`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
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

  return (
    <section className={styles.workspace}>
      <header className={styles.heading}>
        <div>
          <h1>Đăng ký tiếng Anh đầu vào</h1>
          <p>Hồ sơ ôn tập / thi và minh chứng đang chờ đối soát.</p>
        </div>
        <button
          className={styles.refresh}
          onClick={() => setRetry((value) => value + 1)}
          disabled={loading}
        >
          Tải lại
        </button>
      </header>
      {error && <p role="alert">{error}</p>}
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
            {items.map((item) => (
              <details
                key={item.id}
                className={styles.card}
                style={{ marginTop: 14 }}
              >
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
                    "Thanh toán": "Chờ đối soát",
                  }).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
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
            ))}
            <div className={styles.listActions} style={{ marginTop: 20 }}>
              <button
                className={styles.refresh}
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Trang trước
              </button>
              <button
                className={styles.refresh}
                disabled={page * 30 >= total}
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
