"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SortablePhotoGrid from "./SortablePhotoGrid";
import { readIntoMemory } from "@/lib/listingPhotos";
import { heicToJpeg, isHeicFile } from "@/lib/imageCompress";

// Stable id + preview URL per file, so photos keep their identity while being reordered
const previews = new WeakMap<File, { id: string; url: string }>();
function previewFor(file: File) {
  let p = previews.get(file);
  if (!p) {
    p = { id: crypto.randomUUID(), url: URL.createObjectURL(file) };
    previews.set(file, p);
  }
  return p;
}
function forgetPreview(file: File, shown: Set<File>) {
  const p = previews.get(file);
  if (p) URL.revokeObjectURL(p.url);
  previews.delete(file);
  shown.delete(file);
}

interface PhotoUploaderProps {
  photos: File[];
  onPhotosChange: (photos: File[]) => void;
  /** Most photos that can be picked here */
  max?: number;
  /** Photos needed before the listing can go ahead (0 hides the progress bar) */
  minimum?: number;
}

export default function PhotoUploader({
  photos,
  onPhotosChange,
  max = 10,
  minimum = 3,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const picked = Array.from(files);
      if (inputRef.current) inputRef.current.value = "";
      setProblem("");
      const images = picked.filter(
        (f) => (f.type.startsWith("image/") || isHeicFile(f)) && f.size <= 10 * 1024 * 1024
      );
      const skipped = picked.length - images.length;

      setReading(true);
      const copies = await Promise.all(images.map(readIntoMemory));
      const readable = copies.filter((f): f is File => f !== null);
      const unreadable = copies.length - readable.length;

      // HEIC photos show as blank in most browsers: turn them into JPEGs now, so the
      // preview and the upload both work. One at a time, to spare phone memory.
      const ready: File[] = [];
      let heicFailed = 0;
      for (const file of readable) {
        if (!isHeicFile(file)) {
          ready.push(file);
          continue;
        }
        const jpeg = await heicToJpeg(file);
        if (jpeg) ready.push(jpeg);
        else heicFailed++;
      }
      setReading(false);

      const notes: string[] = [];
      if (skipped) notes.push(`${skipped} file${skipped > 1 ? "s were" : " was"} not a photo or bigger than 10MB.`);
      if (unreadable)
        notes.push(
          `${unreadable} photo${unreadable > 1 ? "s" : ""} could not be opened. Try choosing ${unreadable > 1 ? "them" : "it"} from your Gallery or Files app, or take a new photo.`
        );
      if (heicFailed)
        notes.push(
          `${heicFailed} photo${heicFailed > 1 ? "s are" : " is"} in HEIC format and could not be converted. Take a screenshot of ${heicFailed > 1 ? "each photo" : "the photo"} and upload that, or set your camera to save photos as JPEG.`
        );
      setProblem(notes.join(" "));

      onPhotosChange([...photos, ...ready].slice(0, max));
    },
    [photos, onPhotosChange, max]
  );

  // Free preview URLs for photos that were removed. (Not on unmount: the form keeps the
  // same files when the seller steps back to this page, and React's dev mode remounts.)
  const [shown] = useState(() => new Set<File>());
  useEffect(() => {
    for (const file of shown) if (!photos.includes(file)) forgetPreview(file, shown);
    for (const file of photos) shown.add(file);
  }, [photos, shown]);

  const items = photos.map((file) => ({ file, ...previewFor(file) }));
  const byId = new Map(items.map((i) => [i.id, i.file]));

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
          isDragging
            ? "border-brand-400 bg-brand-50/80 scale-[1.01]"
            : "border-stone-200 hover:border-brand-300 hover:bg-stone-50/50"
        }`}
      >
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors ${
          isDragging ? "bg-brand-100" : "bg-stone-100"
        }`}>
          <svg
            className={`w-6 h-6 transition-colors ${isDragging ? "text-brand-600" : "text-stone-400"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>
        <p className="text-stone-700 font-medium text-sm">
          <span className="sm:hidden text-brand-600 font-semibold">Tap to add photos</span>
          <span className="hidden sm:inline">
            <span className="text-brand-600 font-semibold">Click to upload</span> or drag and drop
          </span>
        </p>
        <p className="text-xs text-stone-400 mt-1.5">
          JPG, PNG or HEIC up to 10MB each
        </p>
        {reading && <p className="text-xs text-brand-700 mt-2 font-medium">Adding photos...</p>}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {problem && (
        <p className="mt-3 bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 rounded-lg px-3 py-2 text-sm">{problem}</p>
      )}

      {photos.length > 0 && (
        <div className="mt-4">
          <SortablePhotoGrid
            photos={items.map((i) => ({ id: i.id, src: i.url }))}
            onReorder={(ids) => onPhotosChange(ids.map((id) => byId.get(id)!))}
            onRemove={(id) => onPhotosChange(photos.filter((f) => f !== byId.get(id)))}
          />
          {photos.length > 1 && (
            <p className="mt-2 text-xs text-stone-500">
              Drag photos to change the order, or tap the ☆ star to make one the cover. Buyers see the cover first.
            </p>
          )}
        </div>
      )}

      {/* Progress bar */}
      {minimum > 0 && (
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-stone-100 rounded-full w-32 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                photos.length >= minimum ? "bg-brand-500" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min((photos.length / minimum) * 100, 100)}%` }}
            />
          </div>
          <span className="text-xs text-stone-500 font-medium">{photos.length}/{max}</span>
        </div>
        {photos.length < minimum && (
          <span className="text-xs text-amber-600 font-medium flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Min {minimum} required
          </span>
        )}
        {photos.length >= minimum && (
          <span className="text-xs text-brand-600 font-medium flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Ready
          </span>
        )}
      </div>
      )}
    </div>
  );
}
