"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { privateDocUrl } from "@/lib/privateDocs";
import { formatDateTime } from "@/lib/utils";
import { PrivateDocument } from "@/types";

/** Admin view of private documents. Links expire after 10 minutes. */
export default function PrivateDocViewer({ docs }: { docs: PrivateDocument[] }) {
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const supabase = createClient();
    Promise.all(docs.map(async (d) => [d.id, await privateDocUrl(supabase, d.file_path)] as const)).then((pairs) =>
      setUrls(Object.fromEntries(pairs.filter(([, u]) => u)) as Record<string, string>)
    );
  }, [docs]);

  if (docs.length === 0) return <p className="text-sm text-stone-400">No documents uploaded.</p>;

  return (
    <div className="grid grid-cols-2 gap-2">
      {docs.map((d) => {
        const url = urls[d.id];
        const isPdf = d.file_path.toLowerCase().endsWith(".pdf");
        return (
          <a
            key={d.id}
            href={url || undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="block border border-stone-200 rounded-lg overflow-hidden hover:border-brand-500"
          >
            <div className="aspect-[4/3] bg-stone-100 flex items-center justify-center">
              {url && !isPdf ? (
                <img src={url} alt="Private document" className="w-full h-full object-cover" />
              ) : (
                <FileText className="w-8 h-8 text-stone-400" />
              )}
            </div>
            <p className="text-[11px] text-stone-500 px-2 py-1">{formatDateTime(d.created_at)}</p>
          </a>
        );
      })}
    </div>
  );
}
