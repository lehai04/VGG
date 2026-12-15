import {
  attachmentLabels,
  educationFields,
  knowledgeHours,
  knowledgeSchedule,
  personalFields,
  secondEducationFields,
} from "../../../../shared/knowledge-registration";
import type { EventDefinition } from "../../../../shared/event-form/types";
import type { NextMoveConfig } from "../../../../backend/src/modules/events/next-move-schedule";
import { displayDate, statuses, type Status } from "./api";

export type ExportSheet = {
  headers: string[];
  rows: unknown[][];
  widths: number[];
  vndColumn?: number;
  hyperlinkColumns?: number[];
};

// Match repeated question labels by occurrence so no answers are overwritten.
export function combineRegistrationExports(sheets: ExportSheet[]): ExportSheet {
  const columns = new Map<string, { label: string; width: number }>();
  const keys = sheets.map((sheet) => {
    const occurrences = new Map<string, number>();
    return sheet.headers.map((label, i) => {
      const occurrence = (occurrences.get(label) ?? 0) + 1;
      occurrences.set(label, occurrence);
      const key = JSON.stringify([label, occurrence]);
      if (!columns.has(key))
        columns.set(key, { label, width: sheet.widths[i] });
      return key;
    });
  });
  const allKeys = [...columns.keys()];
  return {
    headers: [...columns.values()].map((column) => column.label),
    widths: [...columns.values()].map((column) => column.width),
    rows: sheets.flatMap((sheet, i) =>
      sheet.rows.map((row) => {
        const values = new Map(keys[i].map((key, index) => [key, row[index]]));
        return allKeys.map((key) => values.get(key) ?? "");
      }),
    ),
  };
}
export type KnowledgeExportEntry = {
  id: string;
  fullName: string;
  citizenId: string;
  email: string;
  phone: string;
  graduateMajor: string;
  masterProgramme: string;
  createdAt: string;
  details: Record<string, unknown>;
  attachments: { id: string; field: string; filename: string }[];
};
export type InfoSessionExportEntry = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  programme: string;
  sessionIds: string[];
  status: Status;
  createdAt: string;
  isVluAlumnus: boolean;
  applicationStage: string | null;
  question: string | null;
  notes: string;
  consentVersion: string;
  consentAt: string;
  attribution: Record<string, string>;
};
export type ManagedExportEntry = {
  id: string;
  answers: Record<string, string | string[]>;
  sessionIds: string[];
  locale: string;
  createdAt: string;
};
const cellValue = (value: unknown): string | number => {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map(cellValue).join("; ");
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (typeof value === "object") return JSON.stringify(value);
  return typeof value === "number" ? value : String(value);
};
const dateValue = (value: string | null | undefined) =>
  value ? displayDate(value) : "";
const dateOnly = (value: string) => value.split("-").reverse().join("/");
const stageNames: Record<string, string> = {
  "tim-hieu": "Đang tìm hiểu chương trình",
  "chuan-bi-ho-so": "Đang chuẩn bị hồ sơ",
  "da-dang-ky": "Đã đăng ký xét tuyển, cần rà soát hồ sơ",
};

export function knowledgeRegistrationExport(
  entries: KnowledgeExportEntry[],
  attachmentUrl: (id: string) => string,
): ExportSheet {
  const fields: [string, string][] = [
    ...[...personalFields, ...educationFields].map(
      ([key, label]): [string, string] => [key, label],
    ),
    ...secondEducationFields.map(([key, label]): [string, string] => [
      key,
      `${label} (văn bằng thứ hai)`,
    ]),
  ];
  const handled = new Set([
    ...fields.map(([key]) => key),
    "courses",
    "estimatedTuition",
    "schedule",
    "note",
    "captchaToken",
    "captchaAnswer",
    "website",
  ]);
  const extraKeys = [
    ...new Set(entries.flatMap((entry) => Object.keys(entry.details))),
  ]
    .filter((key) => !handled.has(key))
    .sort();
  const fileFields = [
    ...new Set([
      ...Object.keys(attachmentLabels),
      ...entries.flatMap((entry) =>
        entry.attachments.map((file) => file.field),
      ),
    ]),
  ];
  const headers = [
    "Mã hồ sơ",
    ...fields.map(([, label]) => label),
    "Học phần đã đăng ký",
    "Học phí tạm tính",
    "Buổi học",
    "Giờ học",
    "Ghi chú bổ sung",
    "Ngày nộp",
    ...extraKeys.map((key) => `Thông tin khác: ${key}`),
    ...fileFields.flatMap((key) => [
      attachmentLabels[key] || key,
      `Liên kết tải ${attachmentLabels[key] || key}`,
    ]),
  ];
  return {
    headers,
    widths: headers.map((label) =>
      label.startsWith("Liên kết")
        ? 65
        : label.includes("Học phần") || label.includes("Ghi chú")
          ? 60
          : 34,
    ),
    vndColumn: headers.indexOf("Học phí tạm tính"),
    hyperlinkColumns: headers.flatMap((label, i) =>
      label.startsWith("Liên kết tải ") ? [i] : [],
    ),
    rows: entries.map((entry) => {
      const values: Record<string, unknown> = { ...entry.details, ...entry };
      const schedule = entry.details.schedule;
      return [
        entry.id,
        ...fields.map(([key]) => cellValue(values[key])),
        cellValue(entry.details.courses),
        cellValue(entry.details.estimatedTuition),
        schedule === "weekend-online" ? knowledgeSchedule : cellValue(schedule),
        schedule === "weekend-online" ? knowledgeHours : "",
        cellValue(entry.details.note),
        dateValue(entry.createdAt),
        ...extraKeys.map((key) => cellValue(entry.details[key])),
        ...fileFields.flatMap((key) => {
          const files = entry.attachments.filter((file) => file.field === key);
          return [
            files.map((file) => file.filename).join("\n"),
            files.map((file) => attachmentUrl(file.id)).join("\n"),
          ];
        }),
      ];
    }),
  };
}

export function infoSessionRegistrationExport(
  entries: InfoSessionExportEntry[],
  event: NextMoveConfig,
): ExportSheet {
  const sessions = [...event.sessions, ...(event.archivedSessions ?? [])];
  const programmes = sessions.flatMap((session) => session.programs);
  const headers = [
    "Mã đăng ký",
    "Họ và tên",
    "Email",
    "Điện thoại",
    "Cựu sinh viên Văn Lang",
    "Ngành quan tâm",
    "Mã ngành",
    "Buổi tham dự",
    "Mã buổi tham dự",
    "Tình trạng hồ sơ",
    "Câu hỏi gửi trước",
    "Trạng thái xử lý",
    "Ghi chú xử lý",
    "Ngày đăng ký",
    "Thời điểm đồng ý",
    "Phiên bản đồng ý",
    "UTM source",
    "UTM medium",
    "UTM campaign",
    "UTM content",
  ];
  return {
    headers,
    widths: headers.map((label) =>
      /Buổi tham dự|Câu hỏi|Ghi chú/.test(label) ? 65 : 30,
    ),
    rows: entries.map((entry) => [
      entry.id,
      entry.fullName,
      entry.email,
      entry.phone,
      cellValue(entry.isVluAlumnus),
      programmes.find(([id]) => id === entry.programme)?.[1] ??
        (entry.programme === "chua-xac-dinh"
          ? "Chưa xác định ngành"
          : entry.programme),
      entry.programme,
      entry.sessionIds
        .map((id) => {
          const session = sessions.find((s) => s.id === id);
          return session
            ? `${dateOnly(session.startsAt.slice(0, 10))} ${session.time} · ${session.title}`
            : id;
        })
        .join("\n"),
      entry.sessionIds.join("; "),
      entry.applicationStage
        ? stageNames[entry.applicationStage] || entry.applicationStage
        : "",
      entry.question ?? "",
      statuses[entry.status] ?? entry.status,
      entry.notes,
      dateValue(entry.createdAt),
      dateValue(entry.consentAt),
      entry.consentVersion,
      ...["utm_source", "utm_medium", "utm_campaign", "utm_content"].map(
        (key) => entry.attribution?.[key] ?? "",
      ),
    ]),
  };
}

export function managedRegistrationExport(
  entries: ManagedExportEntry[],
  event: EventDefinition & { id: string },
): ExportSheet {
  const fields = [...event.fields];
  const known = new Set(fields.map((field) => field.id));
  const unknown = [
    ...new Set(entries.flatMap((entry) => Object.keys(entry.answers))),
  ]
    .filter((key) => !known.has(key))
    .sort();
  const headers = [
    "Mã đăng ký",
    "Sự kiện",
    "Mã sự kiện",
    "Ngày đăng ký",
    "Ngôn ngữ",
    "Buổi tham dự",
    "Mã buổi tham dự",
    ...fields.map((field) => {
      const section = event.formDesign?.sections.find(
        (section) => section.id === field.sectionId,
      );
      return `${section ? `${section.title} / ` : ""}${field.label}`;
    }),
    ...unknown.map((key) => `Câu trả lời khác: ${key}`),
  ];
  return {
    headers,
    widths: headers.map((_, i) => (i >= 7 || i === 5 ? 55 : 30)),
    rows: entries.map((entry) => [
      entry.id,
      event.title,
      event.id,
      dateValue(entry.createdAt),
      entry.locale === "en" ? "English" : "Tiếng Việt",
      entry.sessionIds
        .map((id) => {
          const session = event.sessions.find((s) => s.id === id);
          return session
            ? `${dateOnly(session.date)} ${session.startTime}${session.endTime ? `–${session.endTime}` : ""} · ${session.location}${session.title ? ` · ${session.title}` : ""}`
            : id;
        })
        .join("\n"),
      entry.sessionIds.join("; "),
      ...fields.map((field) => {
        const value = entry.answers[field.id];
        const label = (id: string) => {
          const option = field.options.find((option) => option.id === id);
          return option
            ? entry.locale === "en"
              ? option.enLabel
              : option.label
            : id;
        };
        return Array.isArray(value)
          ? value.map(label).join("; ")
          : value === undefined
            ? ""
            : label(value);
      }),
      ...unknown.map((key) => cellValue(entry.answers[key])),
    ]),
  };
}

export async function collectRegistrationPages<T extends { id: string }>(
  readPage: (
    page: number,
  ) => Promise<{ items: T[]; total: number; totalPages: number }>,
): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let expected: number | undefined;
  for (let page = 1; ; page++) {
    const result = await readPage(page);
    expected ??= result.total;
    if (result.total !== expected)
      throw new Error(
        "Danh sách đăng ký đã thay đổi. Vui lòng xuất lại để đủ thông tin.",
      );
    for (const item of result.items) {
      if (seen.has(item.id))
        throw new Error(
          "Danh sách đăng ký đã thay đổi. Vui lòng xuất lại để tránh trùng hoặc thiếu hồ sơ.",
        );
      seen.add(item.id);
      rows.push(item);
    }
    if (page >= Math.max(1, result.totalPages)) break;
  }
  if (rows.length !== expected)
    throw new Error("Chưa tải đủ thông tin đăng ký. Vui lòng xuất lại.");
  return rows;
}
