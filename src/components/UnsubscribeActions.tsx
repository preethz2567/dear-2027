"use client";

import { useState } from "react";
import Link from "next/link";

interface UnsubscribeActionsProps {
  token: string;
}

export function UnsubscribeActions({ token }: UnsubscribeActionsProps) {
  const [loadingAction, setLoadingAction] = useState<
    "unsubscribe" | "delete" | null
  >(null);
  const [doneStatus, setDoneStatus] = useState<
    "unsubscribed" | "deleted" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAction(action: "unsubscribe" | "delete") {
    setLoadingAction(action);
    setError(null);

    try {
      const response = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        status?: "unsubscribed" | "deleted";
        error?: string;
      };

      if (!response.ok || !data.status) {
        setError(data.error ?? "Unable to complete your request.");
        return;
      }

      setDoneStatus(data.status);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  if (doneStatus === "unsubscribed") {
    return (
      <div className="space-y-4">
        <p role="status" className="font-sans text-base font-bold text-[#23395D]">
          You are unsubscribed. You will not receive any more scheduled letters.
        </p>
        <Link
          href="/"
          className="inline-block rounded-lg border-2 border-[#23395D] bg-[#23395D] px-4 py-2 text-sm font-bold text-[#FFFAF0]"
        >
          Back home
        </Link>
      </div>
    );
  }

  if (doneStatus === "deleted") {
    return (
      <div className="space-y-4">
        <p role="status" className="font-sans text-base font-bold text-[#23395D]">
          Your note, schedule, and email have been deleted.
        </p>
        <Link
          href="/"
          className="inline-block rounded-lg border-2 border-[#23395D] bg-[#23395D] px-4 py-2 text-sm font-bold text-[#FFFAF0]"
        >
          Back home
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => handleAction("unsubscribe")}
          disabled={loadingAction !== null}
          className="cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-6 py-3 font-sans text-base font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {loadingAction === "unsubscribe"
            ? "Unsubscribing..."
            : "Confirm unsubscribe"}
        </button>

        <button
          type="button"
          onClick={() => handleAction("delete")}
          disabled={loadingAction !== null}
          className="cursor-pointer rounded-xl border-[3px] border-[#E4483A] bg-[#FFFAF0] px-6 py-3 font-sans text-base font-extrabold text-[#E4483A] shadow-[4px_4px_0_#E4483A] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {loadingAction === "delete" ? "Deleting..." : "Delete my data"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-bold text-[#E4483A]">
          {error}
        </p>
      )}
    </div>
  );
}
