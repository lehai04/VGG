/** Shared by the browser and API; inspect bytes rather than trusting filenames. */
export const attachmentHeaderSize = 1032;

export function knowledgeAttachmentType(bytes: Uint8Array) {
  const matches = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);

  // Some PDF exporters leave whitespace or a UTF-8 BOM before the PDF header.
  // Permit only this bounded prefix, never arbitrary content before the signature.
  let offset = matches([0xef, 0xbb, 0xbf]) ? 3 : 0;
  while (offset < 1024 && [9, 10, 12, 13, 32].includes(bytes[offset])) offset++;
  if (offset < 1024 && matches([37, 80, 68, 70, 45], offset))
    return "application/pdf";
  if (matches([255, 216, 255])) return "image/jpeg";
  if (matches([137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
}
