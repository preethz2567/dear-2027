"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ResetNoteButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReset() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/dev/reset", { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error ?? "Unable to reset your note.");
        return;
      }

      router.push("/write");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleReset}
        disabled={loading}
        className="cursor-pointer rounded-lg border-2 border-[#E4483A] bg-[#FFFDF8] px-3 py-1.5 text-xs font-bold text-[#E4483A] shadow-[2px_2px_0_#E4483A] hover:bg-[#F7A8B0]/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Resetting..." : "Reset my note"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs font-bold text-[#E4483A]">
          {error}
        </p>
      )}
    </div>
  );
}
