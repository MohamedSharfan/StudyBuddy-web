import Image from "next/image";

/**
 * The StudyBuddy panda. Always the real brand artwork (public/studybuddy-logo.jpg), never a drawing.
 * Small sizes show the panda close up, like the header logo; from 72px the whole badge is shown.
 */
export function Panda({ size = 64, full = size >= 72, className = "" }: { size?: number; full?: boolean; className?: string }) {
  return (
    <span
      className={`relative block flex-none overflow-hidden ${full ? "rounded-[22%] shadow-lg shadow-black/30" : "rounded-xl"} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Image
        src="/studybuddy-logo.jpg"
        alt=""
        fill
        sizes={`${size}px`}
        className={full ? "object-cover" : "object-cover scale-[1.35] translate-y-[6%]"}
      />
    </span>
  );
}
