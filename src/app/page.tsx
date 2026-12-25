import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ContinueWithGoogleButton } from "@/components/ContinueWithGoogleButton";
import { SignOutButton } from "@/components/SignOutButton";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface HomeProps {
  searchParams: Promise<{ authError?: string }>;
}

async function HomeContent({ searchParams }: HomeProps) {
  await connection();
  const { authError } = await searchParams;

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  let existingWriterId: string | null = null;
  if (user) {
    const supabaseAdmin = getSupabaseServerClient();
    const { data: writer } = await supabaseAdmin
      .from("writers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    existingWriterId = writer?.id ?? null;
  }

  return (
    <>
      {authError && (
        <p role="alert">
          Sign-in was cancelled or could not be completed. Please try again.
        </p>
      )}

      {user ? (
        <div>
          <p>
            {existingWriterId ? (
              <Link href={`/write/result/${existingWriterId}`}>
                View your letter preview
              </Link>
            ) : (
              <Link href="/write">Write your note</Link>
            )}
          </p>
          <SignOutButton />
        </div>
      ) : (
        <ContinueWithGoogleButton />
      )}
    </>
  );
}

export default function Home(props: HomeProps) {
  return (
    <main>
      <h1>Letters to My Future Self</h1>
      <p>
        Write a rough note, pick an avatar, and receive AI-written letters
        through 2027.
      </p>
      <Suspense fallback={<p>Loading...</p>}>
        <HomeContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
