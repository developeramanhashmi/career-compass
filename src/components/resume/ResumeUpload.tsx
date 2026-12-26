import { useRef, useState } from "react";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPT =
  ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

/**
 * Pick or drop a resume file. The reader (and the PDF library) is only
 * downloaded after a file is chosen, so the page itself stays light.
 */
export function ResumeUpload({
  fileName,
  onText,
  onClear,
}: {
  fileName: string | null;
  onText: (text: string, fileName: string) => void;
  onClear: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { readResumeFile } = await import("@/lib/resume-file");
      onText(await readResumeFile(file), file.name);
    } catch (e) {
      setError(
        e instanceof Error && e.name === "ResumeFileError"
          ? e.message
          : "We couldn't read this file. Try a PDF or .docx, or paste the text below.",
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  if (fileName) {
    return (
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground">{fileName}</span>
          <span className="block text-xs text-muted-foreground">
            Read on your device. You can edit the text below.
          </span>
        </span>
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove file"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void read(e.dataTransfer.files[0]);
        }}
        disabled={busy}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl border-2 border-dashed p-4 text-left transition-colors",
          drag
            ? "border-primary bg-primary/[0.06]"
            : "border-border bg-muted/40 hover:border-primary/50 hover:bg-primary/[0.03]",
        )}
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.55_0.2_268)] to-[oklch(0.62_0.15_210)] text-white shadow-sm">
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-foreground">
            {busy ? "Reading your resume…" : "Upload resume"}
          </span>
          <span className="block text-xs text-muted-foreground">
            PDF or Word (.docx), up to 5 MB · stays on your phone
          </span>
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload resume file"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
