import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import { LetterReactions } from "@/components/LetterReactions";
import { SignOutButton } from "@/components/SignOutButton";
import { getAvatarSrc, parseStoredAvatar } from "@/lib/avatars";
import { MASCOT_NAME } from "@/lib/constants";
import { formatEmailDate } from "@/lib/email";
import { getOccasionByKey } from "@/lib/occasions";
import { parseReaction } from "@/lib/reactions";
import { getTodayInKolkata } from "@/lib/letter-access";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your letters | Dear 2027",
};

interface OccasionPageProps {
  params: Promise<{ key: string }>;
}

function isHandwrittenLine(
  line: string,
  index: number,
  lastNonEmptyIndex: number
): boolean {
  const trimmed = line.trim().toLowerCase();
  return (
    index === lastNonEmptyIndex ||
    trimmed.startsWith("dear ") ||
    trimmed.startsWith("with love")
  );
}

async function OccasionContent({ params }: OccasionPageProps) {
  await connection();
  const { key } = await params;
  const occasion = getOccasionByKey(key);
  if (!occasion) {
    notFound();
  }

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    redirect(`/?next=${encodeURIComponent(`/occasion/${key}`)}`);
  }

  const supabase = getSupabaseServerClient();
  const { data: writer } = await supabase
    .from("writers")
    .select("id, name, avatar")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!writer) {
    notFound();
  }

  const { data: delivery } = await supabase
    .from("occasion_deliveries")
    .select("occasion_key, reaction")
    .eq("writer_id", writer.id)
    .eq("occasion_key", key)
    .maybeSingle();

  if (!delivery) {
    notFound();
  }

  if (occasion.date > getTodayInKolkata()) {
    return (
      <section className="flex w-full max-w-xl flex-col items-center border-[3px] border-[#23395D] bg-[#FFFAF0] px-6 py-10 text-center shadow-[6px_6px_0_#23395D] sm:px-10">
        <Image
          src="/stickers/envelope-flowers.png"
          alt="Sealed flower envelope"
          width={200}
          height={200}
          className="mb-5 h-36 w-auto sm:h-44"
        />
        <HandDrawnTitle className="text-3xl sm:text-4xl">
          Not ready yet
        </HandDrawnTitle>
        <p className="mt-3 font-sans text-base font-semibold text-[#23395D]">
          This note from {MASCOT_NAME} is still sealed. It opens on{" "}
          <strong>{formatEmailDate(occasion.date)}</strong>.
        </p>
        <Link
          href={`/write/result/${writer.id}`}
          className="mt-6 rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-6 py-3 font-sans text-base font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18]"
        >
          Back to your schedule
        </Link>
      </section>
    );
  }

  const avatarFile = parseStoredAvatar(writer.avatar);
  const lines = occasion.buildBody(writer.name).split(/\r?\n/);
  let lastNonEmptyIndex = -1;
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (lines[i].trim().length > 0) {
      lastNonEmptyIndex = i;
      break;
    }
  }

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-6">
      <article className="relative w-full border-[3px] border-[#23395D] bg-[#FFFAF0] px-6 pb-10 pt-8 shadow-[6px_6px_0_#23395D] sm:px-10 sm:pb-12 sm:pt-10">
        {avatarFile && (
          <div className="float-right mb-3 ml-4 rotate-3 border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] p-1 shadow-[2px_2px_0_#23395D]">
            <Image
              src={getAvatarSrc(avatarFile)}
              alt="Your chosen avatar stamp"
              width={68}
              height={68}
              className="h-14 w-14 object-cover sm:h-16 sm:w-16"
            />
          </div>
        )}

        <div className="max-w-prose">
          <span className="mb-2 inline-block border-2 border-dashed border-[#E4483A] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#23395D]">
            Note from {MASCOT_NAME}
          </span>
          <p className="mb-1 text-xs font-extrabold tracking-wide text-[#E4483A]">
            {formatEmailDate(occasion.date)}
          </p>
          <h1 className="mb-6 font-sans text-xl font-extrabold text-[#23395D] sm:text-2xl">
            {occasion.title}
          </h1>

          <div className="space-y-3 font-display text-xl leading-relaxed text-[#1E1B18] sm:text-2xl">
            {lines.map((line, index) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={index} className="h-2" aria-hidden="true" />;
              }
              if (isHandwrittenLine(trimmed, index, lastNonEmptyIndex)) {
                return (
                  <p
                    key={index}
                    className="text-2xl leading-snug text-[#23395D] sm:text-[1.75rem]"
                  >
                    {trimmed}
                  </p>
                );
              }
              return <p key={index}>{trimmed}</p>;
            })}
          </div>
        </div>
      </article>

      <LetterReactions
        letterId={key}
        endpoint={`/api/occasions/${encodeURIComponent(key)}/reaction`}
        initialReaction={parseReaction(delivery.reaction)}
      />

      <Link
        href={`/write/result/${writer.id}`}
        className="rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-4 py-2 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#CCD6F6]"
      >
        View all scheduled letters
      </Link>
    </div>
  );
}

export default function OccasionPage(props: OccasionPageProps) {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center px-4 py-6 text-[#1E1B18] sm:px-6 sm:py-10">
      <nav
        aria-label="Page actions"
        className="mb-6 flex w-full max-w-2xl items-center justify-between gap-2"
      >
        <Link
          href="/"
          className="rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#CCD6F6]"
        >
          Home
        </Link>
        <SignOutButton />
      </nav>

      <Suspense
        fallback={
          <p className="font-sans text-sm font-bold text-[#23395D]">
            Loading your letter...
          </p>
        }
      >
        <OccasionContent params={props.params} />
      </Suspense>

      <CreatorSupportLink className="mt-8" />
    </main>
  );
}
