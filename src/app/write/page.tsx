import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { SignOutButton } from "@/components/SignOutButton";
import { WriteForm } from "@/components/WriteForm";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Write your letter | Dear 2027",
};

async function WriteContent() {
  await connection();
  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const supabaseAdmin = getSupabaseServerClient();
  const { data: existingWriter } = await supabaseAdmin
    .from("writers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingWriter) {
    redirect(`/write/result/${existingWriter.id}`);
  }

  return <WriteForm />;
}

export default function WritePage() {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center px-4 py-6 text-[#1E1B18] sm:px-6 sm:py-10">
      <nav
        aria-label="Page actions"
        className="mb-6 flex w-full max-w-2xl items-center justify-between gap-2"
      >
        <Link
          href="/"
          className="rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#DCE8F5]"
        >
          Home
        </Link>
        <SignOutButton />
      </nav>

      <Suspense
        fallback={
          <p className="font-sans text-sm font-bold text-[#1E1B18]">
            Loading...
          </p>
        }
      >
        <WriteContent />
      </Suspense>

      <CreatorSupportLink className="mt-8" />
    </main>
  );
}
