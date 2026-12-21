// The branded first image of every Facebook car and parts post: photo on top, details below,
// in NamBuyer's colours and Barlow type. Rendered on the server with next/og.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Listing, PartsListingFull } from "@/types";
import { makeModel, partConditionLabels, yearRange } from "@/lib/parts";
import { discountPercent, formatCurrency } from "@/lib/utils";

export const CARD_SIZE = { width: 1080, height: 1350 }; // 4:5, the tallest Facebook shows in the feed

const C = {
  ink: "#0b1f17",
  deep: "#112f1d",
  lime: "#b5e33f",
  mint: "#cfe0b5",
  muted: "#8fa597",
  line: "rgba(207,224,181,0.18)",
};

type CardFonts = NonNullable<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]>;
let assets: Promise<{ fonts: CardFonts; logo: string }> | null = null;

function loadAssets() {
  assets ??= (async () => {
    const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
    const [medium, semibold, bold, extrabold, svg] = await Promise.all([
      font("Barlow-Medium.ttf"),
      font("Barlow-SemiBold.ttf"),
      font("BarlowSemiCondensed-Bold.ttf"),
      font("BarlowSemiCondensed-ExtraBold.ttf"),
      readFile(join(process.cwd(), "public/logo.svg"), "utf8"),
    ]);
    // Light version of the logo for the dark background: the green car line stays, the lettering turns light.
    const light = svg.replace(/#0f2a1c/g, "#ffffff").replace(/#3d4a43/g, C.mint);
    return {
      fonts: [
        { name: "Barlow", data: medium, weight: 500 as const, style: "normal" as const },
        { name: "Barlow", data: semibold, weight: 600 as const, style: "normal" as const },
        { name: "Barlow Cond", data: bold, weight: 700 as const, style: "normal" as const },
        { name: "Barlow Cond", data: extrabold, weight: 800 as const, style: "normal" as const },
      ],
      logo: `data:image/svg+xml;base64,${Buffer.from(light).toString("base64")}`,
    };
  })();
  return assets;
}

function badges(l: Listing): string[] {
  const out: string[] = [];
  if (l.vehicle_status === "accident_damaged") out.push("Accident damaged");
  else if (l.vehicle_status === "mechanical") out.push("Mechanical issues");
  const d = discountPercent(l);
  if (d && d >= 5) out.push(`${d}% below market`);
  if (l.sale_type === "auction") out.push("Auction");
  else if (l.open_to_swap) out.push("Swap considered");
  return out.slice(0, 2);
}

/** What the card shows, so cars and parts share one design. */
type CardContent = {
  kicker: string;
  title: string;
  price: string;
  priceNote: string;
  specs: string[];
  tags: string[];
  footerNote: string;
};

function listingContent(l: Listing): CardContent {
  return {
    kicker: String(l.year),
    title: `${l.make} ${l.model}`,
    price: formatCurrency(l.asking_price),
    priceNote: l.sale_type === "auction" ? "starting bid" : "offers welcome",
    specs: [l.location, `${l.mileage.toLocaleString("en-US")} km`, l.transmission === "automatic" ? "Automatic" : "Manual", l.fuel_type === "diesel" ? "Diesel" : "Petrol"],
    tags: badges(l),
    footerNote: "See every photo and make an offer",
  };
}

function partsContent(l: PartsListingFull): CardContent {
  const items = [...l.parts_items].sort((a, b) => a.position - b.position).filter((i) => i.available);
  const years = yearRange(l);
  if (l.kind === "stripping") {
    return {
      kicker: l.year_from ? `${l.year_from} · STRIPPING FOR PARTS` : "STRIPPING FOR PARTS",
      title: makeModel(l),
      price: `${items.length} parts`,
      priceNote: "available",
      specs: [l.location, l.engine, l.transmission === "automatic" ? "Automatic" : l.transmission === "manual" ? "Manual" : null].filter((s): s is string => !!s),
      tags: ["Stripping for parts"],
      footerNote: "See the parts list and contact the seller",
    };
  }
  const price = items[0]?.price;
  return {
    kicker: "CAR PART",
    title: items[0]?.label ?? "Car part",
    price: price != null ? formatCurrency(price) : "Ask for a quote",
    priceNote: "",
    specs: [`Fits ${makeModel(l)}${years ? ` ${years}` : ""}`, l.location],
    tags: l.part_condition ? [partConditionLabels[l.part_condition]] : [],
    footerNote: "See the photos and contact the seller",
  };
}

/** PNG bytes of the branded card for a car listing. `photoUrl` is the cover photo (optional). */
export function renderListingCard(l: Listing, photoUrl?: string): Promise<ArrayBuffer> {
  return renderCard(listingContent(l), photoUrl);
}

/** PNG bytes of the branded card for a parts listing. `photoUrl` is the cover photo (optional). */
export function renderPartsCard(l: PartsListingFull, photoUrl?: string): Promise<ArrayBuffer> {
  return renderCard(partsContent(l), photoUrl);
}

async function renderCard(c: CardContent, photoUrl?: string): Promise<ArrayBuffer> {
  if (!photoUrl) return drawCard(c);
  try {
    return await drawCard(c, photoUrl);
  } catch (err) {
    // The photo couldn't be loaded (bad URL, blocked address, download failed): still post a card, without it.
    console.error("Facebook card: drawing without the photo.", err);
    return drawCard(c);
  }
}

async function drawCard(c: CardContent, photoUrl?: string): Promise<ArrayBuffer> {
  const { fonts, logo } = await loadAssets();
  const { specs, tags } = c;

  const res = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.ink, fontFamily: "Barlow" }}>
        {/* Photo */}
        <div style={{ position: "relative", display: "flex", width: 1080, height: 790, background: C.deep }}>
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} width={1080} height={790} style={{ width: 1080, height: 790, objectFit: "cover" }} alt="" />
          )}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 220,
              display: "flex",
              backgroundImage: `linear-gradient(to bottom, rgba(11,31,23,0), ${C.ink})`,
            }}
          />
          {tags.length > 0 && (
            <div style={{ position: "absolute", top: 48, left: 56, display: "flex", gap: 14 }}>
              {tags.map((t) => (
                <div
                  key={t}
                  style={{
                    display: "flex",
                    padding: "12px 24px",
                    borderRadius: 999,
                    background: C.lime,
                    color: C.ink,
                    fontFamily: "Barlow Cond",
                    fontWeight: 800,
                    fontSize: 30,
                    letterSpacing: 1.5,
                    textTransform: "uppercase",
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "8px 64px 52px" }}>
          <div style={{ display: "flex", color: C.lime, fontFamily: "Barlow Cond", fontWeight: 700, fontSize: 36, letterSpacing: 3 }}>
            {c.kicker}
          </div>
          <div
            style={{
              display: "flex",
              color: "#ffffff",
              fontFamily: "Barlow Cond",
              fontWeight: 800,
              fontSize: 68,
              lineHeight: 1.02,
              marginTop: 4,
              maxHeight: 140,
              overflow: "hidden",
            }}
          >
            {c.title}
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 22 }}>
            <div style={{ display: "flex", color: C.lime, fontFamily: "Barlow Cond", fontWeight: 800, fontSize: 92, lineHeight: 1 }}>
              {c.price}
            </div>
            {c.priceNote && <div style={{ display: "flex", color: C.mint, fontWeight: 500, fontSize: 32 }}>{c.priceNote}</div>}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", rowGap: 10, marginTop: 30, color: C.mint, fontWeight: 600, fontSize: 30 }}>
            {specs.map((s, i) => (
              <div key={s + i} style={{ display: "flex", alignItems: "center" }}>
                {i > 0 && <div style={{ width: 2, height: 30, background: C.line, margin: "0 26px" }} />}
                {s}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "auto",
              paddingTop: 34,
              borderTop: `2px solid ${C.line}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} height={88} width={212} style={{ height: 88, width: 212 }} alt="" />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ display: "flex", color: "#ffffff", fontWeight: 600, fontSize: 32 }}>nambuyer.com</div>
              <div style={{ display: "flex", color: C.muted, fontWeight: 500, fontSize: 26, marginTop: 2 }}>
                {c.footerNote}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts }
  );
  return res.arrayBuffer();
}
