"use client";

import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId } from "react";
import { Star, X } from "lucide-react";

export interface SortablePhoto {
  id: string;
  src: string;
}

interface Props {
  photos: SortablePhoto[];
  /** Called with the photo ids in their new order. The first one is the cover. */
  onReorder: (ids: string[]) => void;
  onRemove?: (id: string) => void;
  onOpen?: (id: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Photo grid that can be reordered by dragging (mouse, touch or keyboard) or by tapping
 * the star to make a photo the cover. The first photo is always the cover.
 */
export default function SortablePhotoGrid({ photos, onReorder, onRemove, onOpen, disabled, className }: Props) {
  const sensors = useSensors(
    // A small move starts a drag with a mouse, so a plain click still works
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Press and hold on phones, so swiping still scrolls the page
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Stable id so server and browser render the same accessibility ids
  const dndId = useId();
  const ids = photos.map((p) => p.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(ids, from, to));
  };

  const makeCover = (id: string) => onReorder([id, ...ids.filter((x) => x !== id)]);

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={rectSortingStrategy} disabled={disabled}>
        <div className={className ?? "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3"}>
          {photos.map((photo, index) => (
            <Tile
              key={photo.id}
              photo={photo}
              index={index}
              total={photos.length}
              disabled={disabled}
              onMakeCover={() => makeCover(photo.id)}
              onRemove={onRemove ? () => onRemove(photo.id) : undefined}
              onOpen={onOpen ? () => onOpen(photo.id) : undefined}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function Tile({
  photo,
  index,
  total,
  disabled,
  onMakeCover,
  onRemove,
  onOpen,
}: {
  photo: SortablePhoto;
  index: number;
  total: number;
  disabled?: boolean;
  onMakeCover: () => void;
  onRemove?: () => void;
  onOpen?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id });
  const isCover = index === 0;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative group rounded-xl overflow-hidden bg-stone-50 select-none touch-manipulation ${
        isCover ? "ring-2 ring-brand-500 ring-offset-1" : "border border-stone-200"
      } ${isDragging ? "z-10 shadow-xl scale-105 opacity-90" : ""} ${disabled ? "" : "cursor-grab active:cursor-grabbing"}`}
      {...attributes}
      {...listeners}
      aria-label={`Photo ${index + 1} of ${total}${isCover ? ", cover photo" : ""}. Drag to reorder.`}
    >
      <img
        src={photo.src}
        alt=""
        draggable={false}
        onClick={onOpen}
         className={`w-full aspect-square object-cover ${onOpen ? "cursor-zoom-in" : ""}`}
      />

      {isCover ? (
        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 bg-brand-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-md shadow-sm">
          <Star className="w-3 h-3 fill-current" aria-hidden /> Cover
        </span>
      ) : (
        !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMakeCover();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            aria-label={`Make photo ${index + 1} the cover`}
            title="Make cover photo"
            className="absolute top-1 left-1 w-8 h-8 sm:w-7 sm:h-7 bg-white/90 backdrop-blur-sm text-stone-500 rounded-lg flex items-center justify-center shadow-sm hover:text-brand-600 hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <Star className="w-4 h-4" aria-hidden />
          </button>
        )
      )}

      {onRemove && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-label={`Remove photo ${index + 1}`}
          className="absolute top-1 right-1 w-8 h-8 sm:w-7 sm:h-7 bg-white/90 backdrop-blur-sm text-stone-600 rounded-lg flex items-center justify-center shadow-sm hover:bg-red-500 hover:text-white"
        >
          <X className="w-3.5 h-3.5" aria-hidden />
        </button>
      )}

      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent py-1 px-2 pointer-events-none">
        <p className="text-white text-[10px] font-medium">
          {index + 1}/{total}
        </p>
      </div>
    </div>
  );
}
