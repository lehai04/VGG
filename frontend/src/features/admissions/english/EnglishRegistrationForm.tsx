"use client";

import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCheck,
  Upload,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import LocalizedLink from "@/i18n/components/LocalizedLink";
import {
  englishFees,
  maxEnglishFileSize,
  normalizeEnglishValues,
  transferReference,
  validateEnglishValues,
  type EnglishField,
  type RegistrationKind,
} from "../../../../../backend/src/modules/english/validation";
import {
  attachmentHeaderSize,
  knowledgeAttachmentType,
} from "../../../../../backend/src/modules/knowledge/attachment-type";
import {
  newEnglishDraft,
  readEnglishDraft,
  writeEnglishDraft,
  type DraftFile,
  type EnglishDraft,
} from "./draft";
import styles from "./english.module.css";

const money = (value: number) => `${value.toLocaleString("vi-VN")}đ`;
const choices = [
  ["revision", "Chỉ ôn"],
  ["exam", "Chỉ thi"],
  ["both", "Ôn và thi"],
] as const;
const fields: {
  key: EnglishField;
  label: string;
  example: string;
  hint: string;
  type?: string;
  autoComplete?: string;
}[] = [
  {
    key: "fullName",
    label: "Họ và tên ứng viên",
    example: "Nguyễn Văn An",
    hint: "Viết đầy đủ có dấu, đúng giấy tờ tùy thân.",
    autoComplete: "name",
  },
  {
    key: "birthDate",
    label: "Ngày sinh",
    example: "13/02/2000",
    hint: "Nhập ngày/tháng/năm (dd/mm/yyyy).",
    autoComplete: "bday",
  },
  {
    key: "birthplace",
    label: "Nơi sinh",
    example: "Thành phố Hồ Chí Minh",
    hint: "Ghi tỉnh/thành phố theo giấy khai sinh.",
  },
  {
    key: "gender",
    label: "Giới tính",
    example: "Nam",
    hint: "Chọn giới tính theo giấy tờ tùy thân.",
  },
  {
    key: "documentType",
    label: "Loại giấy tờ",
    example: "CCCD / Số định danh cá nhân",
    hint: "Chọn CCCD hoặc hộ chiếu đang sử dụng.",
  },
  {
    key: "citizenId",
    label: "Số CCCD / Passport",
    example: "079200003567",
    hint: "CCCD gồm 12 chữ số. Hộ chiếu: ví dụ B1234567.",
  },
  {
    key: "identityIssuedDate",
    label: "Ngày cấp",
    example: "13/02/2023",
    hint: "Ngày cấp trên giấy tờ, theo dd/mm/yyyy.",
  },
  {
    key: "identityIssuedAt",
    label: "Nơi cấp",
    example: "Cục QLHCVTTXH",
    hint: "Ghi đúng cơ quan cấp trên giấy tờ tùy thân.",
  },
  {
    key: "phone",
    label: "Số điện thoại (Zalo)",
    example: "0909828000",
    hint: "Số di động 10 số hoặc +84. Cho phép tìm kiếm và thêm vào nhóm Zalo.",
    type: "tel",
    autoComplete: "tel",
  },
  {
    key: "email",
    label: "Email cá nhân",
    example: "nguyenvanan@gmail.com",
    hint: "Dùng email thường xuyên kiểm tra để nhận thông báo.",
    type: "email",
    autoComplete: "email",
  },
];
type Errors = Partial<Record<EnglishField | "portrait" | "paymentProof" | "consent", string>>;

function Required() {
  return (
    <span className={styles.required} aria-hidden="true">
      {" "}
      *
    </span>
  );
}

function StoredFile({ file, portrait }: { file: DraftFile; portrait: boolean }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!portrait) return;
    const value = URL.createObjectURL(file.blob);
    // URL belongs to this effect and is released when the stored Blob changes.
    queueMicrotask(() => setUrl(value));
    return () => URL.revokeObjectURL(value);
  }, [file.blob, portrait]);
  return (
    <div className={styles.storedFile}>
      {portrait && url ? (
        <Image src={url} alt="Ảnh thẻ đã chọn" width={54} height={72} unoptimized />
      ) : (
        <FileCheck size={30} aria-hidden="true" />
      )}
      <div>
        <strong>{file.name}</strong>
        <small>{(file.blob.size / 1024 / 1024).toFixed(2)} MB · Đã chọn</small>
      </div>
    </div>
  );
}

export function EnglishRegistrationForm() {
  const [draft, setDraft] = useState<EnglishDraft | null>(null);
  const current = useRef<EnglishDraft | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const revision = useRef(0);
  const [saveState, setSaveState] = useState<"loading" | "saving" | "saved" | "error">("loading");
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingFile, setCheckingFile] = useState(false);
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  // No initial empty write: hydration must read the saved Blobs before editing is enabled.
  useEffect(() => {
    let active = true;
    readEnglishDraft()
      .then((saved) => {
        if (!active) return;
        const value = saved ?? newEnglishDraft();
        const invalid = validateEnglishValues(value.values);
        if (value.step > 1 && (fields.some(({ key }) => invalid[key]) || !value.portrait))
          value.step = 1;
        else if (value.step > 2 && invalid.kind) value.step = 2;
        current.current = value;
        setDraft(value);
        setSaveState(saved ? "saved" : "saving");
        if (!saved)
          saveQueue.current = writeEnglishDraft(value)
            .then(() => {
              if (active && revision.current === 0) setSaveState("saved");
            })
            .catch(() => {
              if (active) {
                setSaveState("error");
                setStorageError(
                  "Không thể lưu trên thiết bị này. Bật quyền lưu trữ của trình duyệt rồi bấm Thử lưu lại trước khi rời trang.",
                );
              }
            });
      })
      .catch((error) => {
        if (!active) return;
        const value = newEnglishDraft();
        current.current = value;
        setDraft(value);
        setSaveState("error");
        setStorageError(
          error instanceof Error ? error.message : "Không đọc được bản nháp trên trình duyệt.",
        );
      });
    return () => {
      active = false;
    };
  }, []);

  // Immediate, ordered atomic writes include Blob bytes. Only completed transactions say "saved".
  function persist(next: EnglishDraft) {
    const version = ++revision.current;
    setSaveState("saving");
    const saving = saveQueue.current.catch(() => {}).then(() => writeEnglishDraft(next));
    saveQueue.current = saving;
    saving
      .then(() => {
        if (version === revision.current) {
          setSaveState("saved");
          setStorageError("");
        }
      })
      .catch(() => {
        if (version === revision.current) {
          setSaveState("error");
          setStorageError(
            "Chưa lưu được bản nháp. Thiết bị có thể đã hết dung lượng hoặc bị chặn lưu trữ. Thử lưu lại trước khi rời trang.",
          );
        }
      });
    return saving;
  }

  function update(patch: Partial<EnglishDraft>) {
    if (!current.current) return;
    const next = { ...current.current, ...patch };
    current.current = next;
    setDraft(next);
    setMessage("");
    void persist(next);
  }

  function updateField(key: EnglishField, value: string) {
    if (!current.current) return;
    update({ values: { ...current.current.values, [key]: value } });
    setErrors((old) => ({ ...old, [key]: undefined }));
  }

  function focusError(next: Errors, step: number) {
    setErrors(next);
    if (current.current?.step !== step) update({ step });
    setMessage("Vui lòng kiểm tra các mục được đánh dấu trước khi tiếp tục.");
    requestAnimationFrame(() =>
      document.getElementById(`english-${Object.keys(next)[0]}`)?.focus(),
    );
  }

  async function navigate(step: number) {
    if (!current.current) return;
    // Commit before presenting payment, so switching away cannot lose a pending file write.
    try {
      await persist(current.current);
    } catch {
      setMessage("Vui lòng lưu được bản nháp trước khi chuyển bước.");
      return;
    }
    update({ step });
    setErrors({});
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  async function chooseFile(name: "portrait" | "paymentProof", file?: File) {
    if (!file) return;
    setCheckingFile(true);
    try {
      const type = knowledgeAttachmentType(
        new Uint8Array(await file.slice(0, attachmentHeaderSize).arrayBuffer()),
      );
      if (!file.size || file.size > maxEnglishFileSize)
        throw new Error("Tệp phải có dữ liệu và không vượt quá 5 MB.");
      if (!type || (name === "portrait" && type === "application/pdf"))
        throw new Error(
          name === "portrait"
            ? "Ảnh thẻ phải là JPG hoặc PNG."
            : "Minh chứng phải là JPG, PNG hoặc PDF.",
        );
      if (type.startsWith("image/")) {
        const bitmap = await createImageBitmap(file);
        const valid =
          bitmap.width > 0 && bitmap.height > 0 && bitmap.width * bitmap.height <= 40_000_000;
        bitmap.close();
        if (!valid) throw new Error("Ảnh quá lớn. Vui lòng chọn ảnh dưới 40 megapixel.");
      }
      update({ [name]: { name: file.name, blob: file, type } });
      setErrors((old) => ({ ...old, [name]: undefined }));
    } catch (error) {
      setErrors((old) => ({
        ...old,
        [name]: error instanceof Error ? error.message : "Không đọc được tệp. Vui lòng chọn lại.",
      }));
    } finally {
      setCheckingFile(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!current.current || busy || checkingFile) return;
    const value = current.current;
    const invalid = validateEnglishValues(value.values);
    const personal: Errors = Object.fromEntries(
      fields.filter(({ key }) => invalid[key]).map(({ key }) => [key, invalid[key]]),
    );
    if (!value.portrait) personal.portrait = "Vui lòng tải ảnh thẻ chân dung 3×4.";
    if (Object.keys(personal).length) {
      focusError(personal, 1);
      return;
    }
    if (value.step === 1) {
      await navigate(2);
      return;
    }
    if (invalid.kind) {
      focusError({ kind: invalid.kind }, 2);
      return;
    }
    if (value.step === 2) {
      await navigate(3);
      return;
    }
    const payment: Errors = {};
    if (!value.paymentProof) payment.paymentProof = "Vui lòng đính kèm minh chứng thanh toán.";
    if (!value.consent) payment.consent = "Vui lòng xác nhận thông tin trước khi gửi.";
    if (Object.keys(payment).length) {
      focusError(payment, 3);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await persist(value);
      const body = new FormData();
      for (const [key, text] of Object.entries(normalizeEnglishValues(value.values)))
        body.set(key, text);
      body.set("requestId", value.requestId);
      body.set("consent", "yes");
      body.set("website", "");
      for (const key of ["portrait", "paymentProof"] as const) {
        const file = value[key]!;
        body.set(key, file.blob, file.name);
      }
      const response = await fetch("/api/english-registrations", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(30_000),
      });
      const payload = await response.json();
      if (!response.ok || payload.success !== true || !payload.data?.id) {
        if (payload.errors) {
          const apiErrors = payload.errors as Errors;
          const step =
            fields.some(({ key }) => apiErrors[key]) || apiErrors.portrait
              ? 1
              : apiErrors.kind
                ? 2
                : 3;
          focusError(apiErrors, step);
        }
        throw new Error(
          payload.message || "Chưa xác nhận được hồ sơ đã tiếp nhận. Vui lòng thử lại.",
        );
      }
      setSuccess(payload.data.id);
      // Only a confirmed server response clears the draft. Network errors retain its retry key.
      try {
        await saveQueue.current;
        await writeEnglishDraft(null);
      } catch {
        setStorageError(
          "Hồ sơ đã tiếp nhận nhưng chưa xóa được bản nháp trên thiết bị. Bạn có thể bấm Xóa bản nháp.",
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "TimeoutError"
          ? "Chưa nhận được xác nhận từ hệ thống. Bản nháp vẫn được giữ; bạn có thể gửi lại mà không tạo hồ sơ trùng."
          : error instanceof Error
            ? error.message
            : "Không gửi được hồ sơ. Bản nháp vẫn được giữ để bạn thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function clearDraft() {
    if (!window.confirm("Xóa thông tin và các ảnh/tệp đã lưu trên thiết bị này?")) return;
    try {
      await saveQueue.current.catch(() => {});
      await writeEnglishDraft(null);
      const value = newEnglishDraft();
      current.current = value;
      setDraft(value);
      setSuccess("");
      setErrors({});
      setMessage("");
      await persist(value);
    } catch {
      setStorageError("Không xóa được bản nháp. Vui lòng kiểm tra quyền lưu trữ của trình duyệt.");
    }
  }

  const reference = draft ? transferReference(draft.values.fullName, draft.values.citizenId) : "";
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(`Đã sao chép ${label}.`);
    } catch {
      setCopied("Không sao chép tự động được. Bạn có thể chọn và sao chép nội dung hiển thị.");
    }
  }

  function attachment(name: "portrait" | "paymentProof") {
    if (!draft) return null;
    const portrait = name === "portrait";
    const file = draft[name];
    return (
      <div className={styles.attachment}>
        <label htmlFor={`english-${name}`}>
          {portrait ? "Ảnh thẻ chân dung 3×4" : "Minh chứng thanh toán"}
          <Required />
        </label>
        <div className={styles.upload}>
          {file ? (
            <StoredFile file={file} portrait={portrait} />
          ) : (
            <Upload size={28} aria-hidden="true" />
          )}
          <label className={styles.fileButton} htmlFor={`english-${name}`}>
            {file ? "Đổi tệp" : portrait ? "Chọn ảnh thẻ" : "Chọn tệp minh chứng"}
          </label>
          <input
            className={styles.fileInput}
            id={`english-${name}`}
            type="file"
            accept={portrait ? ".jpg,.jpeg,.png" : ".jpg,.jpeg,.png,.pdf"}
            required={!file}
            aria-describedby={`${name}-help`}
            aria-invalid={Boolean(errors[name])}
            onChange={(event) => {
              void chooseFile(name, event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </div>
        <p id={`${name}-help`} className={errors[name] ? styles.fieldError : styles.hint}>
          {errors[name] ||
            (portrait
              ? "JPG/PNG, tối đa 5 MB. Ảnh 3×4, nền trắng, xám hoặc xanh. Ví dụ: anh-the-nguyen-van-an.jpg."
              : "JPG/PNG/PDF, tối đa 5 MB. Ví dụ: bien-lai-thanh-toan.pdf. Chụp rõ số tiền, thời gian và nội dung giao dịch.")}
        </p>
      </div>
    );
  }

  return (
    <main id="main-content" className={styles.page}>
      <div className={styles.container}>
        <LocalizedLink href="/admissions" className={styles.back}>
          <ChevronLeft size={18} /> Tuyển sinh
        </LocalizedLink>
        <p className={styles.eyebrow}>VIỆN SAU ĐẠI HỌC · VĂN LANG</p>
        <h1>Đăng ký ôn &amp; thi tiếng Anh đầu vào</h1>
        <p className={styles.lead}>
          Hoàn tất 3 bước để đăng ký. Các mục có dấu <Required /> đều bắt buộc.
        </p>
        {!draft ? (
          <p role="status">Đang khôi phục bản nháp…</p>
        ) : success ? (
          <section className={styles.card} aria-labelledby="english-success">
            <h2 id="english-success" tabIndex={-1}>
              Đã tiếp nhận hồ sơ đăng ký
            </h2>
            <p>
              Mã hồ sơ: <strong>{success}</strong>
            </p>
            <p>Viện sẽ đối soát minh chứng thanh toán và liên hệ theo thông tin bạn đã đăng ký.</p>
            {storageError && <p role="alert">{storageError}</p>}
            <LocalizedLink href="/admissions" className={styles.primary}>
              Về trang tuyển sinh
            </LocalizedLink>
            <button type="button" className={styles.textButton} onClick={clearDraft}>
              Xóa bản nháp / Đăng ký mới
            </button>
          </section>
        ) : (
          <>
            <ol className={styles.steps} aria-label="Tiến trình đăng ký">
              {["Thông tin cá nhân", "Nội dung đăng ký", "Thanh toán"].map((label, index) => (
                <li
                  key={label}
                  className={
                    draft.step === index + 1
                      ? styles.activeStep
                      : draft.step > index + 1
                        ? styles.doneStep
                        : ""
                  }
                  aria-current={draft.step === index + 1 ? "step" : undefined}
                >
                  <span>
                    {draft.step > index + 1 ? <Check size={18} aria-hidden="true" /> : index + 1}
                  </span>
                  <strong>{label}</strong>
                </li>
              ))}
            </ol>
            <div className={styles.draftBar}>
              <p role="status" className={saveState === "error" ? styles.fieldError : ""}>
                {saveState === "saved"
                  ? "Đã lưu bản nháp"
                  : saveState === "error"
                    ? "Chưa lưu được bản nháp"
                    : "Đang lưu bản nháp…"}
              </p>
              <button
                type="button"
                className={styles.textButton}
                disabled={busy || checkingFile}
                onClick={clearDraft}
              >
                Xóa bản nháp
              </button>
            </div>
            {storageError && (
              <div className={styles.error} role="alert">
                <p>{storageError}</p>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => {
                    if (current.current) void persist(current.current);
                  }}
                >
                  <RotateCcw size={16} /> Thử lưu lại
                </button>
              </div>
            )}
            <form onSubmit={submit} noValidate>
              <fieldset disabled={busy || checkingFile} className={styles.formFieldset}>
                <section className={styles.card} aria-labelledby="english-step-title">
                  <header className={styles.cardHeading}>
                    <span>0{draft.step}</span>
                    <h2 id="english-step-title" ref={heading} tabIndex={-1}>
                      {
                        ["Thông tin cá nhân", "Nội dung đăng ký", "Thanh toán & minh chứng"][
                          draft.step - 1
                        ]
                      }
                    </h2>
                  </header>
                  {draft.step === 1 && (
                    <>
                      <div className={styles.fields}>
                        {fields.map(({ key, label, hint, example, type, autoComplete }) => (
                          <div
                            key={key}
                            className={`${styles.field} ${key === "fullName" ? styles.fullWidth : ""}`}
                          >
                            <label htmlFor={`english-${key}`}>
                              {label}
                              <Required />
                            </label>
                            {key === "gender" || key === "documentType" ? (
                              <select
                                id={`english-${key}`}
                                name={key}
                                required
                                value={draft.values[key]}
                                onChange={(event) => updateField(key, event.target.value)}
                                aria-invalid={Boolean(errors[key])}
                                aria-describedby={`${key}-help`}
                              >
                                <option value="" disabled>
                                  Chọn {label.toLowerCase()}
                                </option>
                                {(key === "gender"
                                  ? [
                                      ["Nam", "Nam"],
                                      ["Nữ", "Nữ"],
                                      ["Khác", "Khác"],
                                    ]
                                  : [
                                      ["cccd", "CCCD / Số định danh cá nhân"],
                                      ["passport", "Hộ chiếu (Passport)"],
                                    ]
                                ).map(([value, title]) => (
                                  <option key={value} value={value}>
                                    {title}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={`english-${key}`}
                                name={key}
                                type={type ?? "text"}
                                value={draft.values[key]}
                                placeholder={
                                  key === "citizenId" && draft.values.documentType === "passport"
                                    ? "B1234567"
                                    : example
                                }
                                required
                                maxLength={
                                  key === "citizenId"
                                    ? 12
                                    : key === "email"
                                      ? 190
                                      : /Date$/.test(key)
                                        ? 10
                                        : 160
                                }
                                inputMode={
                                  key === "citizenId" && draft.values.documentType === "cccd"
                                    ? "numeric"
                                    : /Date$/.test(key)
                                      ? "numeric"
                                      : undefined
                                }
                                autoComplete={autoComplete ?? "off"}
                                aria-invalid={Boolean(errors[key])}
                                aria-describedby={`${key}-help`}
                                onChange={(event) => updateField(key, event.target.value)}
                                onBlur={() => {
                                  const invalid = validateEnglishValues(current.current!.values);
                                  setErrors((old) => ({ ...old, [key]: invalid[key] }));
                                }}
                              />
                            )}
                            <p
                              id={`${key}-help`}
                              className={errors[key] ? styles.fieldError : styles.hint}
                            >
                              {errors[key] || hint}
                            </p>
                          </div>
                        ))}
                      </div>
                      {attachment("portrait")}
                    </>
                  )}
                  {draft.step === 2 && (
                    <>
                      <fieldset
                        className={styles.choices}
                        id="english-kind"
                        tabIndex={-1}
                        aria-describedby="kind-help"
                      >
                        <legend>
                          Hình thức đăng ký
                          <Required />
                        </legend>
                        <p id="kind-help" className={errors.kind ? styles.fieldError : styles.hint}>
                          {errors.kind || "Chọn một phương án. Ví dụ: Ôn và thi."}
                        </p>
                        {choices.map(([value, label]) => (
                          <label
                            key={value}
                            className={draft.values.kind === value ? styles.selectedChoice : ""}
                          >
                            <input
                              type="radio"
                              name="kind"
                              value={value}
                              checked={draft.values.kind === value}
                              required
                              onChange={() => updateField("kind", value)}
                            />
                            <strong>{label}</strong>
                            <span>{money(englishFees[value])}</span>
                          </label>
                        ))}
                      </fieldset>
                      <div className={styles.summary}>
                        <h3>Tóm tắt đăng ký</h3>
                        <dl>
                          <div>
                            <dt>Ứng viên</dt>
                            <dd>{draft.values.fullName}</dd>
                          </div>
                          <div>
                            <dt>Nội dung</dt>
                            <dd>
                              {choices.find(([value]) => value === draft.values.kind)?.[1] ??
                                "Chưa chọn"}
                            </dd>
                          </div>
                          {draft.values.kind && (
                            <>
                              <div>
                                <dt>Phí ôn</dt>
                                <dd>
                                  {money(draft.values.kind === "exam" ? 0 : englishFees.revision)}
                                </dd>
                              </div>
                              <div>
                                <dt>Lệ phí thi</dt>
                                <dd>
                                  {money(draft.values.kind === "revision" ? 0 : englishFees.exam)}
                                </dd>
                              </div>
                            </>
                          )}
                        </dl>
                        <p className={styles.total}>
                          <span>Tổng thanh toán</span>
                          <strong>
                            {money(englishFees[draft.values.kind as RegistrationKind] ?? 0)}
                          </strong>
                        </p>
                      </div>
                      <p className={styles.hint}>
                        Bạn có thể quay lại sửa thông tin trước khi gửi.
                      </p>
                    </>
                  )}
                  {draft.step === 3 && (
                    <>
                      <p className={styles.total}>
                        <span>
                          {choices.find(([value]) => value === draft.values.kind)?.[1]} · Tổng thanh
                          toán
                        </span>
                        <strong>
                          {money(englishFees[draft.values.kind as RegistrationKind] ?? 0)}
                        </strong>
                      </p>
                      <div className={styles.payment}>
                        <div className={styles.qr}>
                          <Image
                            src="/images/english-payment-qr.png"
                            alt="Mã QR Agribank nhận thanh toán của Trường Đại học Văn Lang"
                            width={226}
                            height={226}
                            unoptimized
                          />
                          <a
                            href="/images/english-payment-qr.png"
                            download="QR-thanh-toan-Van-Lang.png"
                          >
                            <Download size={16} /> Tải ảnh QR
                          </a>
                        </div>
                        <div className={styles.bank}>
                          <h3>AGRIBANK</h3>
                          <span>Tên tài khoản</span>
                          <strong>TRUONG DAI HOC VAN LANG</strong>
                          <span>Số tài khoản</span>
                          <div className={styles.copyRow}>
                            <strong>1602201363522</strong>
                            <button
                              type="button"
                              onClick={() => copy("1602201363522", "số tài khoản")}
                              aria-label="Sao chép số tài khoản"
                            >
                              <Copy size={17} />
                            </button>
                          </div>
                          <span>Nội dung chuyển khoản</span>
                          <div className={styles.reference}>{reference}</div>
                          <button
                            className={styles.secondary}
                            type="button"
                            onClick={() => copy(reference, "nội dung chuyển khoản")}
                          >
                            <Copy size={16} /> Sao chép nội dung
                          </button>
                          <p className={styles.hint}>
                            Tự tạo từ họ tên không dấu và số giấy tờ bạn đã nhập. Sau khi quét QR,
                            nhập đúng số tiền và nội dung này trong ứng dụng ngân hàng.
                          </p>
                        </div>
                      </div>
                      {copied && (
                        <p className={styles.hint} role="status">
                          {copied}
                        </p>
                      )}
                      {attachment("paymentProof")}
                      <label className={styles.consent}>
                        <input
                          id="english-consent"
                          type="checkbox"
                          checked={draft.consent}
                          required
                          aria-describedby="consent-error"
                          onChange={(event) => {
                            update({ consent: event.target.checked });
                            setErrors((old) => ({ ...old, consent: undefined }));
                          }}
                        />
                        <span>
                          Tôi xác nhận thông tin đăng ký là chính xác và đồng ý sử dụng thông tin để
                          xử lý đăng ký.
                          <Required />
                        </span>
                      </label>
                      {errors.consent && (
                        <p id="consent-error" className={styles.fieldError}>
                          {errors.consent}
                        </p>
                      )}
                      <p className={styles.hint}>Minh chứng sẽ được đối soát sau khi gửi hồ sơ.</p>
                    </>
                  )}
                </section>
                {message && (
                  <p className={styles.error} role="alert">
                    {message}
                  </p>
                )}
                <div className={styles.actions}>
                  {draft.step > 1 ? (
                    <button
                      className={styles.secondary}
                      type="button"
                      onClick={() => navigate(draft.step - 1)}
                    >
                      <ChevronLeft size={18} /> Quay lại
                    </button>
                  ) : (
                    <LocalizedLink className={styles.secondary} href="/admissions">
                      Về tuyển sinh
                    </LocalizedLink>
                  )}
                  <button className={styles.primary} type="submit">
                    {busy
                      ? "Đang gửi hồ sơ…"
                      : checkingFile
                        ? "Đang kiểm tra tệp…"
                        : draft.step === 3
                          ? "Gửi đăng ký"
                          : "Tiếp tục"}
                    <ChevronRight size={18} />
                  </button>
                </div>
              </fieldset>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
