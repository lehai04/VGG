import type { XlsxImage } from "@/lib/create-xlsx";
import { displayDate } from "./api";
import {
  collectRegistrationPages,
  type ExportSheet,
} from "./registration-exports";

export type EnglishExportEntry = {
  id: string;
  fullName: string;
  citizenId: string;
  phone: string;
  email: string;
  kind: string;
  amount: number;
  reference: string;
  createdAt: string;
  details: Record<string, unknown>;
  attachments: {
    id: string;
    field: string;
    filename: string;
    mediaType: string;
  }[];
};
export const englishKindLabels: Record<string, string> = {
  revision: "Chỉ ôn",
  exam: "Chỉ thi",
  both: "Ôn và thi",
};
export const englishFileLabels: Record<string, string> = {
  portrait: "Ảnh thẻ",
  paymentProof: "Minh chứng thanh toán",
};

export function englishRegistrationExport(
  entries: EnglishExportEntry[],
  fileUrl: (id: string) => string,
): ExportSheet {
  const handled = new Set([
    "birthDate",
    "birthplace",
    "gender",
    "documentType",
    "identityIssuedDate",
    "identityIssuedAt",
    "paymentStatus",
    "consentAt",
  ]);
  const extraKeys = [
    ...new Set(entries.flatMap((entry) => Object.keys(entry.details))),
  ]
    .filter((key) => !handled.has(key))
    .sort();
  const headers = [
    "Mã hồ sơ",
    "Ngày đăng ký",
    "Họ và tên ứng viên",
    "Ngày sinh",
    "Nơi sinh",
    "Giới tính",
    "Loại giấy tờ",
    "Số CCCD / Passport",
    "Ngày cấp",
    "Nơi cấp",
    "Số điện thoại (Zalo)",
    "Email cá nhân",
    "Nội dung đăng ký",
    "Tổng thanh toán",
    "Nội dung chuyển khoản",
    "Trạng thái thanh toán",
    "Thời điểm xác nhận",
    "Tên tệp ảnh thẻ",
    "Liên kết ảnh thẻ gốc",
    "Ảnh thẻ",
    "Tên tệp minh chứng",
    "Liên kết minh chứng gốc",
    "Minh chứng thanh toán",
    ...extraKeys.map((key) => `Thông tin khác: ${key}`),
  ];
  const text = (value: unknown) =>
    value === undefined || value === null
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  return {
    headers,
    widths: headers.map((header) =>
      header === "Ảnh thẻ" || header === "Minh chứng thanh toán"
        ? 32
        : header.startsWith("Liên kết")
          ? 60
          : 32,
    ),
    vndColumn: headers.indexOf("Tổng thanh toán"),
    hyperlinkColumns: [
      headers.indexOf("Liên kết ảnh thẻ gốc"),
      headers.indexOf("Liên kết minh chứng gốc"),
    ],
    rows: entries.map((entry) => {
      const files = ["portrait", "paymentProof"].flatMap((field) => {
        const file = entry.attachments.find((file) => file.field === field);
        return [
          file?.filename ?? "",
          file ? fileUrl(file.id) : "",
          file?.mediaType === "application/pdf"
            ? "Tệp PDF – mở liên kết bản gốc"
            : "",
        ];
      });
      return [
        entry.id,
        displayDate(entry.createdAt),
        entry.fullName,
        text(entry.details.birthDate),
        text(entry.details.birthplace),
        text(entry.details.gender),
        entry.details.documentType === "passport"
          ? "Hộ chiếu"
          : "CCCD / Số định danh cá nhân",
        entry.citizenId,
        text(entry.details.identityIssuedDate),
        text(entry.details.identityIssuedAt),
        entry.phone,
        entry.email,
        englishKindLabels[entry.kind] ?? entry.kind,
        entry.amount,
        entry.reference,
        entry.details.paymentStatus === "PENDING_REVIEW"
          ? "Chờ đối soát"
          : text(entry.details.paymentStatus),
        typeof entry.details.consentAt === "string"
          ? displayDate(entry.details.consentAt)
          : "",
        ...files,
        ...extraKeys.map((key) => text(entry.details[key])),
      ];
    }),
  };
}

export async function collectEnglishExportEntries(
  selectedIds: string[] | undefined,
  readPage: (
    page: number,
  ) => Promise<{
    items: EnglishExportEntry[];
    total: number;
    totalPages: number;
  }>,
  readSelected: (ids: string[]) => Promise<{ items: EnglishExportEntry[] }>,
) {
  const ids =
    selectedIds ??
    (await collectRegistrationPages(readPage)).map((entry) => entry.id);
  if (new Set(ids).size !== ids.length)
    throw new Error("Danh sách hồ sơ bị trùng. Vui lòng tải lại.");
  const result = new Map<string, EnglishExportEntry>();
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const { items } = await readSelected(batch);
    for (const item of items) {
      if (!batch.includes(item.id) || result.has(item.id))
        throw new Error("Danh sách hồ sơ đã thay đổi. Vui lòng xuất lại.");
      result.set(item.id, item);
    }
  }
  if (result.size !== ids.length)
    throw new Error("Chưa tải đủ hồ sơ đã chọn. Vui lòng xuất lại.");
  return ids.map((id) => result.get(id)!);
}

export async function loadEnglishExportImages(
  entries: EnglishExportEntry[],
  fileUrl: (id: string) => string,
  onProgress: (done: number, total: number) => void,
  fetchFile: typeof fetch = fetch,
): Promise<XlsxImage[]> {
  const images: XlsxImage[] = [];
  let done = 0;
  for (const [row, entry] of entries.entries()) {
    for (const [field, column] of [
      ["portrait", 19],
      ["paymentProof", 22],
    ] as const) {
      const file = entry.attachments.find((file) => file.field === field);
      if (!file)
        throw new Error(
          `Hồ sơ ${entry.fullName} thiếu ${englishFileLabels[field].toLowerCase()}. Vui lòng kiểm tra lại.`,
        );
      if (["image/png", "image/jpeg"].includes(file.mediaType)) {
        const url = fileUrl(file.id);
        const response = await fetchFile(
          `${url}${url.includes("?") ? "&" : "?"}preview=1`,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: AbortSignal.timeout(20_000),
          },
        );
        if (
          !response.ok ||
          response.headers.get("content-type")?.split(";")[0] !== "image/png"
        )
          throw new Error(
            `Không tải được ${file.filename}. Kiểm tra kết nối hoặc đăng nhập lại rồi xuất lại.`,
          );
        const data = new Uint8Array(await response.arrayBuffer());
        const width = Number(response.headers.get("x-image-width")),
          height = Number(response.headers.get("x-image-height"));
        if (
          !data.length ||
          data.length > 512 * 1024 ||
          ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => data[i] === v) ||
          !Number.isInteger(width) ||
          !Number.isInteger(height) ||
          width < 1 ||
          width > 210 ||
          height < 1 ||
          height > 180
        )
          throw new Error(
            `Ảnh xem trước ${file.filename} không hợp lệ. Vui lòng xuất lại.`,
          );
        images.push({
          row: row + 1,
          column,
          data,
          format: "png",
          width,
          height,
          description: `${entry.fullName} – ${englishFileLabels[field]}`,
        });
      } else if (
        field !== "paymentProof" ||
        file.mediaType !== "application/pdf"
      )
        throw new Error(`Định dạng tệp ${file.filename} không được hỗ trợ.`);
      onProgress(++done, entries.length * 2);
    }
  }
  return images;
}
