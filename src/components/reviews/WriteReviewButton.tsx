"use client";

import { useEffect, useState } from "react";
import { PenLine } from "lucide-react";
import { openReviewForm, reviewSent } from "./ReviewPrompt";

/** Opens the review form. Hidden on a device that has already sent a review. */
export function WriteReviewButton({ className = "btn btn-sm" }: { className?: string }) {
  const [sent, setSent] = useState(true);
  useEffect(() => {
    setSent(reviewSent());
    const onStorage = () => setSent(reviewSent());
    window.addEventListener("storage", onStorage);
    const t = window.setInterval(onStorage, 3000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(t);
    };
  }, []);
  if (sent) return null;
  return (
    <button type="button" onClick={openReviewForm} className={className}>
      <PenLine size={16} /> Write a review
    </button>
  );
}
