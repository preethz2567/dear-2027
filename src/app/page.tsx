import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ContinueWithGoogleButton } from "@/components/ContinueWithGoogleButton";
import { SignOutButton } from "@/components/SignOutButton";
import { Sticker } from "@/components/Sticker";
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
    <div className="flex flex-col items-center gap-3">
      {authError && (
        <p
          role="alert"
          className="rounded-lg border-2 border-[#E4483A] bg-[#FFFDF8] px-4 py-2 text-sm font-bold text-[#E4483A]"
        >
          Sign-in was cancelled or could not be completed. Please try again.
        </p>
      )}

      {user ? (
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href={existingWriterId ? `/write/result/${existingWriterId}` : "/write"}
            className="rounded-xl border-[3px] border-[#1E1B18] bg-[#FFC93C] px-7 py-3 text-lg font-extrabold text-[#1E1B18] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
          >
            {existingWriterId ? "Open your letter" : "Write your note"}
          </Link>
          <SignOutButton />
        </div>
      ) : (
        <ContinueWithGoogleButton />
      )}
    </div>
  );
}

export default function Home(props: HomeProps) {
  return (
    <main className="bg-floral-beige relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden px-5 py-8 text-[#1E1B18]">
      {/* Upper-left corner: Star sticker */}
      <div className="absolute left-3 top-3 -rotate-12 sm:left-8 sm:top-6">
        <Sticker
          src="/stickers/star.png"
          alt="Star sticker"
          width={104}
          height={100}
          imageClassName="h-16 w-auto sm:h-24"
        />
      </div>

      {/* Upper-right corner: Stamp sticker */}
      <div className="absolute right-3 top-3 rotate-6 sm:right-8 sm:top-6">
        <Sticker
          src="/stickers/stamp.png"
          alt="Postage stamp sticker"
          width={104}
          height={110}
          imageClassName="h-16 w-auto sm:h-24"
        />
      </div>

      {/* Centered diary page with tape attached to the top edge */}
      <section className="relative mt-8 flex w-full max-w-md flex-col items-center border-[3px] border-[#1E1B18] bg-[#FFFDF8] px-6 pb-8 pt-10 text-center shadow-[6px_6px_0_#1E1B18] sm:mt-4 sm:max-w-lg sm:px-9 sm:pb-9 sm:pt-11">
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <Sticker
            src="/stickers/tape.png"
            alt="Pink tape strip"
            width={150}
            height={55}
            imageClassName="h-10 w-auto sm:h-11"
          />
        </div>

        <h1 className="font-display text-4xl leading-tight text-[#1E1B18] sm:whitespace-nowrap sm:text-[2.75rem]">
          Write to future you
        </h1>

        <p className="mt-1.5 text-base font-semibold text-[#1E1B18] sm:text-lg">
          Your letters arrive through 2027.
        </p>

        <div className="my-4 flex items-center justify-center">
          <Sticker
            src="/stickers/hero-cat.png"
            alt="Cat holding a letter"
            width={240}
            height={220}
            priority
            imageClassName="h-44 w-auto sm:h-48"
          />
        </div>

        <Suspense
          fallback={
            <p className="text-sm font-bold text-[#1E1B18]">Loading...</p>
          }
        >
          <HomeContent searchParams={props.searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
