"use client";

import { useEffect, useState } from "react";

// Every picture uses the same scene (road, mountains, green stripe) with the car
// in the same spot, so the slides only swap the car.
const slides = [
  { src: "/hero/mercedes-below-market-v2.jpg", alt: "Silver Mercedes-Benz sedan below market value" },
  { src: "/hero/golf-r-damaged-v2.jpg", alt: "Accident-damaged blue Volkswagen Golf 7 R" },
  { src: "/hero/mazda-mechanical-v2.jpg", alt: "Red Mazda Demio with a mechanical issue" },
  { src: "/hero/hilux-rebuilt-v2.jpg", alt: "Rebuilt white Toyota Hilux GD-6 single cab" },
];

const INTERVAL_MS = 4500;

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
          aria-hidden={i !== index}
          className={`absolute inset-0 w-full h-full object-cover object-left transition-opacity duration-1000 [mask-image:linear-gradient(to_right,transparent,black_22%)] ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <div className="absolute right-6 bottom-5 flex gap-1.5 z-10">
        {slides.map((s, i) => (
          <button
            key={s.src}
            onClick={() => setIndex(i)}
            aria-label={`Show ${s.alt}`}
            className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/60"}`}
          />
        ))}
      </div>
    </div>
  );
}
