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
import { getAvatarSrc } from "@/lib/avatars";
import { formatEmailDate } from "@/lib/email";
import { stripLeadingDateLine } from "@/lib/gemini";
import { loadAuthorizedLetter } from "@/lib/letter-access";

export const metadata: Metadata = {
  title: "Your letters | Dear 2027",
};

interface LetterPageProps {
  params: Promise<{ id: string }>;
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

async function LetterContent({ params }: LetterPageProps) {
  await connection();
  const { id } = await params;

  const access = await loadAuthorizedLetter(id);

  if (access.status === "unauthenticated") {
    redirect(`/?next=${encodeURIComponent(`/letter/${id}`)}`);
  }

  if (access.status === "not_found") {
    notFound();
  }

  if (access.status === "sealed") {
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
          This letter is still sealed. It opens on{" "}
          <strong>{formatEmailDate(access.sendDate)}</strong>.
        </p>
        <Link
          href={`/write/result/${access.writerId}`}
          className="mt-6 rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-6 py-3 font-sans text-base font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18]"
        >
          Back to your schedule
        </Link>
      </section>
    );
  }

  const lines = access.body
    ? stripLeadingDateLine(access.body).split(/\r?\n/)
    : [];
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
        {access.avatarFile && (
          <div className="float-right mb-3 ml-4 rotate-3 border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] p-1 shadow-[2px_2px_0_#23395D]">
            <Image
              src={getAvatarSrc(access.avatarFile)}
              alt="Your chosen avatar stamp"
              width={68}
              height={68}
              className="h-14 w-14 object-cover sm:h-16 sm:w-16"
            />
          </div>
        )}

        <div className="max-w-prose">
          <p className="mb-1 text-xs font-extrabold tracking-wide text-[#E4483A]">
            {formatEmailDate(access.sendDate)}
          </p>
          {access.subject && (
            <h1 className="mb-6 font-sans text-xl font-extrabold text-[#23395D] sm:text-2xl">
              {access.subject}
            </h1>
          )}

          {access.body ? (
            <div className="space-y-3 text-base leading-relaxed text-[#1E1B18]">
              {lines.map((line, index) => {
                const trimmed = line.trim();
                if (!trimmed) {
                  return <div key={index} className="h-2" aria-hidden="true" />;
                }
                if (isHandwrittenLine(trimmed, index, lastNonEmptyIndex)) {
                  return (
                    <p
                      key={index}
                      className="font-display text-2xl leading-snug text-[#23395D] sm:text-[1.75rem]"
                    >
                      {trimmed}
                    </p>
                  );
                }
                return (
                  <p key={index} className="font-sans">
                    {trimmed}
                  </p>
                );
              })}
            </div>
          ) : (
            <p className="font-sans text-base font-semibold text-[#1E1B18]">
              This letter has not been written yet.
            </p>
          )}
        </div>
      </article>

      <LetterReactions letterId={id} initialReaction={access.reaction} />

      <Link
        href={`/write/result/${access.writerId}`}
        className="rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-4 py-2 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#CCD6F6]"
      >
        View all scheduled letters
      </Link>
    </div>
  );
}

export default function LetterPage(props: LetterPageProps) {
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
        <LetterContent params={props.params} />
      </Suspense>

      <CreatorSupportLink className="mt-8" />
    </main>
  );
}
