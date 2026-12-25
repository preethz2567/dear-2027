import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SignOutButton } from "@/components/SignOutButton";
import { WriteForm } from "@/components/WriteForm";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  return (
    <>
      <p>
        <Link href="/">Back home</Link>
      </p>
      <SignOutButton />
      <WriteForm />
    </>
  );
}

export default function WritePage() {
  return (
    <main>
      <h1>Write a Note to Your Future Self</h1>
      <Suspense fallback={<p>Loading...</p>}>
        <WriteContent />
      </Suspense>
    </main>
  );
}
