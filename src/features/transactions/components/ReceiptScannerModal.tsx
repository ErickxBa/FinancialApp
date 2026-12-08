"use client";

import { useState, type ChangeEvent } from "react";
import { Camera, CheckCircle2, FileImage, Loader2, ScanText, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { formatCurrency } from "@/shared/utils/currency";
import {
  parseReceiptText,
  type ParsedReceiptResult,
} from "@/features/transactions/utils/receiptParser";
import { useQuickExpense } from "@/features/transactions/hooks/useQuickExpenseContext";

export function ReceiptScannerModal() {
  const { isScannerOpen, closeScanner, openModal } = useQuickExpense();

  const [scanning, setScanning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedReceiptResult | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isScannerOpen) {
    return null;
  }

  function handleResetAndClose() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setParsedResult(null);
    setProgressPct(0);
    setErrorMessage(null);
    closeScanner();
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setParsedResult(null);
    setErrorMessage(null);
    setProgressPct(0);
    setScanning(true);

    try {
      const { recognize } = await import("tesseract.js");
      const result = await recognize(file, "spa+eng", {
        logger: (msg) => {
          if (msg.status === "recognizing text" && typeof msg.progress === "number") {
            setProgressPct(Math.round(msg.progress * 100));
          }
        },
      });

      const parsed = parseReceiptText(result.data.text ?? "");
      setParsedResult(parsed);
    } catch {
      setErrorMessage(
        "No se pudo leer la imagen del recibo. Intenta con una foto más nítida e iluminada."
      );
    } finally {
      setScanning(false);
    }
  }

  function handleApplyToFastExpense() {
    if (!parsedResult) {
      return;
    }
    const amount = parsedResult.amount ?? undefined;
    const notes = parsedResult.merchant;
    handleResetAndClose();
    openModal({ amount, notes });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-scanner-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanText className="h-5 w-5 text-brand" />
            <h2 id="ocr-scanner-title" className="text-base font-bold text-ink">
              Escáner local de recibos (OCR)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Cerrar escáner"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs text-ink-muted">
          Procesamiento 100% local en tu navegador (sin enviar fotos a servidores externos). Toma una foto o sube una imagen de tu factura.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand/50 bg-brand/5 px-3 py-4 text-center text-xs font-semibold text-brand transition-colors hover:bg-brand/10">
            <Camera className="h-5 w-5" />
            <span>Tomar foto</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void handleFileSelected(e)}
              disabled={scanning}
              className="sr-only"
            />
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-surface-border bg-canvas px-3 py-4 text-center text-xs font-semibold text-ink transition-colors hover:border-brand/50">
            <FileImage className="h-5 w-5 text-ink-muted" />
            <span>Subir imagen</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileSelected(e)}
              disabled={scanning}
              className="sr-only"
            />
          </label>
        </div>

        {scanning ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-surface-border bg-canvas p-3.5 text-xs">
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
            <div className="flex-1">
              <p className="font-semibold text-ink">
                Analizando recibo localmente ({progressPct}%)...
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-border/50">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        {parsedResult ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-growth/40 bg-growth/10 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-growth">
              <CheckCircle2 className="h-4 w-4" />
              <span>Lectura completada</span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-surface p-3 border border-surface-border">
              <div>
                <p className="text-[11px] text-ink-muted">Comercio detectado</p>
                <p className="truncate font-bold text-ink">
                  {parsedResult.merchant}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Total detectado</p>
                <p className="tabular-nums font-bold text-danger">
                  {parsedResult.amount !== null
                    ? formatCurrency(parsedResult.amount)
                    : "No detectado"}
                </p>
              </div>
            </div>

            <details className="rounded-lg border border-surface-border bg-surface p-2.5">
              <summary className="cursor-pointer text-[11px] font-medium text-ink-muted">
                Ver texto extraído por OCR
              </summary>
              <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap text-[11px] text-ink">
                {parsedResult.rawText || "(Sin texto legible)"}
              </pre>
            </details>

            <Button onClick={handleApplyToFastExpense} fullWidth>
              Usar en Gasto Rápido
            </Button>
          </div>
        ) : null}

        <div className="mt-4 flex justify-end">
          <Button variant="secondary" size="sm" onClick={handleResetAndClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}
