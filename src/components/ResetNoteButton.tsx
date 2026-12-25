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
    <div>
      <button type="button" onClick={handleReset} disabled={loading}>
        {loading ? "Resetting..." : "Reset my note"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
