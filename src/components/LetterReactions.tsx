"use client";

import { useState } from "react";
import { ReactionIcon } from "@/components/ReactionIcon";
import { REACTION_OPTIONS, type LetterReaction } from "@/lib/reactions";

interface LetterReactionsProps {
  letterId: string;
  initialReaction: LetterReaction | null;
}

export function LetterReactions({
  letterId,
  initialReaction,
}: LetterReactionsProps) {
  const [selected, setSelected] = useState<LetterReaction | null>(
    initialReaction
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(reaction: LetterReaction) {
    if (saving || selected === reaction) return;

    const previous = selected;
    setSelected(reaction);
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/letters/${letterId}/reaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setSelected(previous);
        setError(data.error ?? "Could not save your reaction.");
      }
    } catch {
      setSelected(previous);
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="reaction-heading"
      className="w-full border-[3px] border-[#23395D] bg-[#F2F7FC] px-4 py-5 shadow-[4px_4px_0_#23395D] sm:px-6"
    >
      <h2
        id="reaction-heading"
        className="text-center font-display text-2xl text-[#23395D]"
      >
        How did this letter feel?
      </h2>

      <div
        role="group"
        aria-label="Letter reactions"
        className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {REACTION_OPTIONS.map((option) => {
          const isSelected = selected === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={isSelected}
              disabled={saving}
              onClick={() => void handleSelect(option.key)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3 text-center font-sans text-xs font-extrabold transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23395D] disabled:cursor-not-allowed motion-reduce:transition-none sm:text-sm ${
                isSelected
                  ? "-translate-y-0.5 border-[#23395D] bg-[#23395D] text-[#FFFAF0] shadow-[3px_3px_0_#1E1B18]"
                  : "border-[#23395D] bg-[#FFFAF0] text-[#23395D] shadow-[2px_2px_0_#23395D] hover:-translate-y-0.5 hover:bg-[#DCE8F5]"
              }`}
            >
              <ReactionIcon reaction={option.key} className="h-7 w-7" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 text-center text-xs font-bold text-[#E4483A]"
        >
          {error}
        </p>
      )}
    </section>
  );
}
