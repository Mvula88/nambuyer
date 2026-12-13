"use client";

import { useRef, useState } from "react";
import { FileText, Lock, X } from "lucide-react";
import { DOC_ACCEPT, docProblem } from "@/lib/utils";
import { readIntoMemory } from "@/lib/listingPhotos";

/** Pick one or more private documents (photos or PDF). Shows a private-file notice. */
export default function DocPicker({
  files,
  onChange,
  max = 3,
  label = "Add photo or PDF",
  photosOnly = false,
  capture,
  showNotice = true,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  label?: string;
  /** Only allow photos (no PDF), e.g. for a photo taken of the car */
  photosOnly?: boolean;
  /** Open the phone camera straight away: "user" for the front (selfie) camera */
  capture?: "user" | "environment";
  /** Show the "only NamBuyer staff can see this" line (hide it when another picker shows it) */
  showNotice?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  const add = async (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    if (inputRef.current) inputRef.current.value = "";
    setError("");
    const next = [...files];
    setReading(true);
    for (const f of picked) {
      const problem = docProblem(f) || (photosOnly && f.type === "application/pdf" ? "Please upload a photo, not a PDF." : null);
      if (problem) {
        setError(problem);
        continue;
      }
      if (next.length >= max) break;
      // Copy into memory now: some Android phones lose access to a picked file before
      // the upload starts, and the upload then fails without reaching the server
      const copy = await readIntoMemory(f);
      if (!copy) {
        setError("That file could not be opened. Try choosing it from your Gallery or Files app, or take a new photo.");
        continue;
      }
      next.push(copy);
    }
    setReading(false);
    onChange(next);
  };

  return (
    <div>
      <div className="space-y-2">
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-sm">
            <FileText className="w-4 h-4 text-stone-500 shrink-0" />
            <span className="flex-1 min-w-0 truncate text-stone-800">{f.name}</span>
            <button
              type="button"
              onClick={() => onChange(files.filter((_, j) => j !== i))}
              className="-m-2 p-2 shrink-0 text-stone-400 hover:text-red-600"
              aria-label="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      {files.length < max && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={reading}
          className="mt-2 w-full border-2 border-dashed border-stone-300 hover:border-brand-500 rounded-lg py-4 text-sm font-medium text-stone-600 hover:text-brand-700 transition-colors disabled:opacity-60"
        >
          {reading ? "Adding..." : label}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={photosOnly || capture ? "image/*" : DOC_ACCEPT}
        capture={capture}
        multiple={max > 1}
        className="hidden"
        onChange={(e) => add(e.target.files)}
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {showNotice && (
      <p className="mt-2 flex items-start sm:items-center gap-1.5 text-xs text-stone-500">
        <Lock className="w-3.5 h-3.5 shrink-0 mt-px sm:mt-0" />
        Private: only NamBuyer staff can see this. Other members never see your documents.
      </p>
      )}
    </div>
  );
}
