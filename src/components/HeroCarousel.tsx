"use client";

import { useEffect, useState } from "react";

// Every picture uses the same scene (road, mountains, green stripe) with the car
// in the same spot, so the slides only swap the car.
const slides = [
  { src: "/hero/mercedes-below-market-v3.jpg", alt: "Silver Mercedes-Benz sedan below market value" },
  { src: "/hero/golf-r-damaged-v3.jpg", alt: "Accident-damaged blue Volkswagen Golf 7 R" },
  { src: "/hero/mazda-mechanical-v3.jpg", alt: "Red Mazda Demio with a mechanical issue" },
  { src: "/hero/hilux-rebuilt-v3.jpg", alt: "Rebuilt white Toyota Hilux GD-6 single cab" },
];

const INTERVAL_MS = 4500;

/**
 * The car and its label sit on the right of each picture, so on narrow screens
 * the picture is anchored to the right (the empty sky on the left gets cropped).
 * On large screens it sits beside the headline and fades into the page on its left edge.
 */
export default function HeroCarousel({ className = "" }: { className?: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`overflow-hidden ${className}`}>
      {slides.map((s, i) => (
        <img
          key={s.src}
          src={s.src}
          alt={s.alt}
          width={1944}
          height={860}
          decoding="async"
          fetchPriority={i === 0 ? "high" : "low"}
          aria-hidden={i !== index}
          className={`absolute inset-0 w-full h-full object-cover object-right lg:object-left transition-opacity duration-1000 lg:[mask-image:linear-gradient(to_right,transparent,black_22%)] ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <div className="absolute right-2 bottom-1 lg:right-4 lg:bottom-3 flex z-10">
        {slides.map((s, i) => (
          // Bigger invisible tap area around each small dot, so it is easy to hit with a thumb.
          <button
            key={s.src}
            onClick={() => setIndex(i)}
            aria-label={`Show ${s.alt}`}
            className="p-2 flex items-center"
          >
            <span
              className={`block h-1.5 rounded-full shadow-sm transition-all ${
                i === index ? "w-5 bg-white" : "w-1.5 bg-white/60"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
