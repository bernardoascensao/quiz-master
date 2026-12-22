import { useState } from "react";

// Profile picture with a fallback (the initial of the name) for missing or broken images.
// Google profile pictures often fail to load when a Referer header is sent, hence no-referrer.
export default function Avatar({ name, picture, className = "" }: { name: string; picture: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!picture || failedSrc === picture) {
    return (
      <div
        role="img"
        aria-label={`Profile picture of ${name}`}
        className={`flex items-center justify-center bg-indigo-100 text-indigo-800 font-bold select-none ${className}`}
      >
        {(name?.trim()[0] ?? "?").toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={picture}
      alt={`Profile picture of ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(picture)}
      className={`object-cover ${className}`}
    />
  );
}
