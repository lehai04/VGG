/** Used by both the browser and API. Format checks do not verify identity ownership. */
export const englishFees = {
  revision: 1_000_000,
  exam: 1_000_000,
  both: 2_000_000,
} as const;
export type RegistrationKind = keyof typeof englishFees;
export const maxEnglishFileSize = 5 * 1024 * 1024;
export const englishFields = [
  "fullName",
  "birthDate",
  "birthplace",
  "gender",
  "documentType",
  "citizenId",
  "identityIssuedDate",
  "identityIssuedAt",
  "phone",
  "email",
  "kind",
] as const;
export type EnglishField = (typeof englishFields)[number];
export type EnglishValues = Record<EnglishField, string>;
export const emptyEnglishValues: EnglishValues = {
  fullName: "",
  birthDate: "",
  birthplace: "",
  gender: "",
  documentType: "cccd",
  citizenId: "",
  identityIssuedDate: "",
  identityIssuedAt: "",
  phone: "",
  email: "",
  kind: "",
};

export function normalizePhone(value: string) {
  return value
    .trim()
    .replace(/[\s().-]/g, "")
    .replace(/^\+84/, "0");
}

export function normalizeEnglishValues(values: EnglishValues): EnglishValues {
  return Object.fromEntries(
    englishFields.map((key) => [
      key,
      key === "phone"
        ? normalizePhone(values[key])
        : key === "citizenId"
          ? values[key].trim().toUpperCase()
          : values[key].trim().replace(/\s+/g, " "),
    ]),
  ) as EnglishValues;
}

export function parseEnglishDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(`${y}-${m}-${d}T00:00:00Z`);
  return Number.isFinite(+date) &&
    date.toISOString().slice(0, 10) === `${y}-${m}-${d}`
    ? date
    : null;
}

export function transferReference(fullName: string, citizenId: string) {
  const name = fullName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return `SDH-AVDV-${name}-${citizenId.trim().toUpperCase()}`;
}

export function validateEnglishValues(source: EnglishValues, now = new Date()) {
  const values = normalizeEnglishValues(source);
  const errors: Partial<Record<EnglishField, string>> = {};
  for (const key of englishFields) {
    if (!values[key]) errors[key] = "Vui lòng điền hoặc chọn thông tin này.";
    else if (values[key].length > (key === "email" ? 190 : 160))
      errors[key] = "Thông tin quá dài.";
  }
  if (
    values.fullName &&
    !/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)+$/u.test(values.fullName)
  )
    errors.fullName =
      "Nhập đầy đủ họ tên, chỉ gồm chữ, khoảng trắng, dấu nháy hoặc gạch nối.";
  if (values.phone && !/^0[35789]\d{8}$/.test(values.phone))
    errors.phone =
      "Nhập số di động Việt Nam 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09 (chấp nhận +84).";
  if (values.email && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(values.email))
    errors.email = "Email chưa đúng định dạng. Ví dụ: nguyenvanan@gmail.com.";
  if (!["cccd", "passport"].includes(values.documentType))
    errors.documentType = "Vui lòng chọn CCCD hoặc hộ chiếu.";
  if (values.gender && !["Nam", "Nữ", "Khác"].includes(values.gender))
    errors.gender = "Vui lòng chọn giới tính hợp lệ.";
  const today = now.toLocaleDateString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const birth = parseEnglishDate(values.birthDate);
  const issued = parseEnglishDate(values.identityIssuedDate);
  const future = (date: Date) => date.toISOString().slice(0, 10) > today;
  if (
    values.birthDate &&
    (!birth || future(birth) || birth.getUTCFullYear() < 1900)
  )
    errors.birthDate =
      "Ngày sinh phải có thật, từ năm 1900 đến hiện tại, theo dd/mm/yyyy.";
  if (
    values.identityIssuedDate &&
    (!issued || future(issued) || (birth && issued < birth))
  )
    errors.identityIssuedDate =
      "Ngày cấp phải có thật, không trước ngày sinh hoặc sau hôm nay (dd/mm/yyyy).";
  if (values.citizenId && values.documentType === "cccd") {
    if (
      !/^\d{12}$/.test(values.citizenId) ||
      /^(\d)\1{11}$/.test(values.citizenId) ||
      values.citizenId.startsWith("000")
    )
      errors.citizenId =
        "CCCD/số định danh cá nhân phải có đúng 12 chữ số, không dùng dãy số lặp hoặc mã 000.";
    else if (birth) {
      const digit = Number(values.citizenId[3]);
      const year =
        1900 +
        Math.floor(digit / 2) * 100 +
        Number(values.citizenId.slice(4, 6));
      if (year !== birth.getUTCFullYear())
        errors.citizenId =
          "Năm sinh trong số CCCD không khớp ngày sinh đã nhập. Kiểm tra lại cả hai mục.";
      else if (
        ["Nam", "Nữ"].includes(values.gender) &&
        digit % 2 !== (values.gender === "Nữ" ? 1 : 0)
      )
        errors.citizenId =
          "Thông tin giới tính trong số CCCD không khớp lựa chọn đã nhập.";
    }
  }
  if (
    values.citizenId &&
    values.documentType === "passport" &&
    (!/^[A-Z0-9]{6,12}$/.test(values.citizenId) ||
      /^(.)\1+$/.test(values.citizenId))
  )
    errors.citizenId =
      "Hộ chiếu gồm 6–12 chữ cái in hoa hoặc chữ số, không có khoảng trắng. Ví dụ: B1234567.";
  if (values.kind && !Object.hasOwn(englishFees, values.kind))
    errors.kind = "Vui lòng chọn chỉ ôn, chỉ thi hoặc ôn và thi.";
  return errors;
}
