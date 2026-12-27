"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface ContinueWithGoogleButtonProps {
  nextPath?: string;
}

export function ContinueWithGoogleButton({
  nextPath,
}: ContinueWithGoogleButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const callbackUrl = nextPath
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
        : `${window.location.origin}/auth/callback`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (oauthError) {
        setError("Google sign-in failed. Please try again.");
        setLoading(false);
      }
    } catch {
      setError("Google sign-in failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleSignIn}
        disabled={loading}
        className="cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-7 py-3.5 text-lg font-extrabold text-[#FFFDF8] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
      >
        {loading ? "Redirecting to Google..." : "Continue with Google"}
      </button>
      {error && (
        <p role="alert" className="text-sm font-bold text-[#E4483A]">
          {error}
        </p>
      )}
    </div>
  );
}
