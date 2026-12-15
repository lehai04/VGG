import {
  emptyEnglishValues,
  englishFields,
  type EnglishValues,
} from "../../../../../backend/src/modules/english/validation";

export type DraftFile = { name: string; blob: Blob; type: string };
export type EnglishDraft = {
  version: 1;
  requestId: string;
  step: number;
  values: EnglishValues;
  portrait?: DraftFile;
  paymentProof?: DraftFile;
  consent: boolean;
};
const dbName = "vgg-english-registration";

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(new Error("Kho bản nháp đang bị khóa. Đóng các tab đăng ký khác rồi thử lại."));
  });
}

export function newEnglishDraft(): EnglishDraft {
  return {
    version: 1,
    requestId: crypto.randomUUID(),
    step: 1,
    values: { ...emptyEnglishValues },
    consent: false,
  };
}

/** One atomic record includes the actual Blob bytes, not just a filename/object URL. */
export async function readEnglishDraft(): Promise<EnglishDraft | undefined> {
  const db = await database();
  try {
    const stored = await new Promise<EnglishDraft | undefined>((resolve, reject) => {
      const request = db.transaction("drafts").objectStore("drafts").get("current");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!stored) return;
    if (stored.version !== 1 || !stored.values || !/^[a-f0-9-]{36}$/i.test(stored.requestId))
      throw new Error("Bản nháp không hợp lệ. Vui lòng xóa bản nháp để bắt đầu lại.");
    return {
      ...stored,
      step: Math.min(3, Math.max(1, Number(stored.step) || 1)),
      values: Object.fromEntries(
        englishFields.map((key) => [
          key,
          typeof stored.values[key] === "string" ? stored.values[key] : emptyEnglishValues[key],
        ]),
      ) as EnglishValues,
      portrait: stored.portrait?.blob instanceof Blob ? stored.portrait : undefined,
      paymentProof: stored.paymentProof?.blob instanceof Blob ? stored.paymentProof : undefined,
      consent: stored.consent === true,
    };
  } finally {
    db.close();
  }
}

export async function writeEnglishDraft(draft: EnglishDraft | null) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("drafts", "readwrite");
      const store = transaction.objectStore("drafts");
      if (draft) store.put(draft, "current");
      else store.delete("current");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Không lưu được bản nháp."));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}
