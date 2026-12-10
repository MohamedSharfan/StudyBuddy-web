import Image from "next/image";

/** The AI Panda mascot (public/ai-panda.png): the round badge used for the Panda button, the chat header and Panda's replies. */
export function PandaAvatar({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`relative block flex-none overflow-hidden rounded-full ${className}`} style={{ width: size, height: size }} aria-hidden>
      <Image src="/ai-panda.png" alt="" fill sizes={`${size}px`} className="object-cover" />
    </span>
  );
}
