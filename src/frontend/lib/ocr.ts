"use client";

import { parseReceiptText } from "@backend/domain/receipt-parser.engine";
import type { ParsedReceiptResult } from "@shared/types";

export async function scanReceiptImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ParsedReceiptResult> {
  const { recognize } = await import("tesseract.js");
  const result = await recognize(file, "spa+eng", {
    logger: (msg) => {
      if (
        msg.status === "recognizing text" &&
        typeof msg.progress === "number" &&
        onProgress
      ) {
        onProgress(Math.round(msg.progress * 100));
      }
    },
  });

  return parseReceiptText(result.data.text ?? "");
}
