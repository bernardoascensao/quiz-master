import { ReactNode } from "react";

// Dismissible message shown at the top of the lobby (errors and notices)
export default function Banner({ kind, children, onDismiss }: { kind: "error" | "info"; children: ReactNode; onDismiss: () => void }) {
  const styles = kind === "error"
    ? "bg-red-50 text-red-800 border-red-200"
    : "bg-blue-50 text-blue-800 border-blue-200";

  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`w-full max-w-lg mb-4 flex items-start justify-between gap-3 border rounded-lg px-4 py-3 ${styles}`}
    >
      <p>{children}</p>
      <button
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="font-bold cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        ✕
      </button>
    </div>
  );
}
