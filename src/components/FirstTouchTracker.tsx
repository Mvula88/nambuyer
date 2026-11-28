"use client";

import { useEffect } from "react";
import { captureFirstTouch } from "@/lib/tracking";

export default function FirstTouchTracker() {
  useEffect(() => {
    captureFirstTouch();
  }, []);
  return null;
}
