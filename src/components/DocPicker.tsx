"use client";

import { useRef, useState } from "react";
import { FileText, Lock, X } from "lucide-react";
import { DOC_ACCEPT, docProblem } from "@/lib/utils";

/** Pick one or more private documents (photos or PDF). Shows a private-file notice. */
export default function DocPicker({
  files,
  onChange,
  max = 3,
  label = "Add photo or PDF",
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const add = (list: FileList | null) => {
    if (!list) return;
    setError("");
    const next = [...files];
    for (const f of Array.from(list)) {
      const problem = docProblem(f);
      if (problem) {
        setError(problem);
        continue;
      }
      if (next.length < max) next.push(f);
    }
    onChange(next);
    if (inputRef.current) inputRef.current.value = "";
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
          className="mt-2 w-full border-2 border-dashed border-stone-300 hover:border-brand-500 rounded-lg py-4 text-sm font-medium text-stone-600 hover:text-brand-700 transition-colors"
        >
          {label}
        </button>
      )}
      <input ref={inputRef} type="file" accept={DOC_ACCEPT} multiple className="hidden" onChange={(e) => add(e.target.files)} />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <p className="mt-2 flex items-start sm:items-center gap-1.5 text-xs text-stone-500">
        <Lock className="w-3.5 h-3.5 shrink-0 mt-px sm:mt-0" />
        Private: only NamBuyer staff can see this. Buyers never see your documents.
      </p>
    </div>
  );
}
