"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="cursor-pointer rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#DCE8F5] disabled:cursor-not-allowed disabled:opacity-45"
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
