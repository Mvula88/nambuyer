// Meta (Facebook) Pixel: tells Meta which ad visitors went on to sign up or list a car,
// so ads can be optimised for real sellers and we can see the cost per listing.
// The Pixel ID is public (it is visible in every page's HTML anyway).

const id = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
export const META_PIXEL_ID = /^\d+$/.test(id) ? id : "";

type Fbq = (...args: unknown[]) => void;

/** Sends a standard Pixel event. Does nothing if the Pixel isn't configured or is blocked. */
export function trackPixel(event: string, params?: Record<string, unknown>) {
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (META_PIXEL_ID && fbq) fbq("track", event, params);
  } catch {
    // Tracking is optional
  }
}
