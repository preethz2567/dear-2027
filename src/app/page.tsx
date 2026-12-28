import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ContinueWithGoogleButton } from "@/components/ContinueWithGoogleButton";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { GinghamTape } from "@/components/GinghamTape";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import { SignOutButton } from "@/components/SignOutButton";
import { Sticker } from "@/components/Sticker";
import { MASCOT_NAME } from "@/lib/constants";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface HomeProps {
  searchParams: Promise<{ authError?: string; next?: string }>;
}

async function HomeContent({ searchParams }: HomeProps) {
  await connection();
  const { authError, next } = await searchParams;
  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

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
    <div className="flex flex-col items-center gap-3">
      {authError && (
        <p
          role="alert"
          className="rounded-lg border-2 border-[#E4483A] bg-[#FFFAF0] px-4 py-2 text-sm font-bold text-[#E4483A]"
        >
          Sign-in was cancelled or could not be completed. Please try again.
        </p>
      )}

      {user ? (
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href={existingWriterId ? `/write/result/${existingWriterId}` : "/write"}
            className="rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-7 py-3 text-lg font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
          >
            {existingWriterId ? "Open your letter" : "Write your note"}
          </Link>
          <SignOutButton />
        </div>
      ) : (
        <ContinueWithGoogleButton nextPath={safeNext} />
      )}
    </div>
  );
}

export default function Home(props: HomeProps) {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden px-6 py-10 text-[#1E1B18] sm:px-10 sm:py-8">
      {/* Centered diary card with pink tape at top center */}
      <section className="relative flex w-full max-w-md flex-col items-center border-[3px] border-[#23395D] bg-[#F2F7FC] px-6 pb-9 pt-10 text-center shadow-[6px_6px_0_#23395D] sm:max-w-xl sm:px-10 sm:pb-10 sm:pt-11">
        {/* Pale blue gingham tape at top center */}
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <GinghamTape />
        </div>

        <p className="mb-1 text-base font-extrabold uppercase tracking-[0.14em] text-[#23395D]">
          Dear 2027
        </p>

        <HandDrawnTitle className="text-4xl sm:whitespace-nowrap sm:text-5xl">
          Write to future you
        </HandDrawnTitle>

        <p className="mt-2 text-base font-semibold text-[#23395D] sm:text-lg">
          One note now. Little reminders all year.
        </p>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#1E1B18]">
          Write just one note about how you want 2027 to feel and who
          you&apos;re becoming. Like a gentle tap on the shoulder, {MASCOT_NAME}{" "}
          will send you warm words of reassurance from past you for the rest of
          the year.
        </p>

        <div className="my-4 flex items-center justify-center">
          <Sticker
            src="/stickers/hero-bunny.png"
            alt={`${MASCOT_NAME} the bunny holding a letter`}
            width={180}
            height={287}
            priority
            imageClassName="h-52 w-auto sm:h-60"
          />
        </div>

        <Suspense
          fallback={
            <p className="text-sm font-bold text-[#23395D]">Loading...</p>
          }
        >
          <HomeContent searchParams={props.searchParams} />
        </Suspense>

        <nav
          aria-label="Legal"
          className="mt-5 flex items-center justify-center gap-3 text-xs font-bold text-[#23395D]"
        >
          <Link href="/privacy" className="underline hover:text-[#1E1B18]">
            Privacy
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms" className="underline hover:text-[#1E1B18]">
            Terms
          </Link>
        </nav>

        <CreatorSupportLink className="mt-2" />
      </section>
    </main>
  );
}
