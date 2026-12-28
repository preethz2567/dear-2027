import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { EnvelopeReveal } from "@/components/EnvelopeReveal";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import { PompomCompanion } from "@/components/PompomCompanion";
import { ResetNoteButton } from "@/components/ResetNoteButton";
import { SignOutButton } from "@/components/SignOutButton";
import { WelcomeEmailPopup } from "@/components/WelcomeEmailPopup";
import { parseStoredAvatar } from "@/lib/avatars";
import { getTodayInKolkata } from "@/lib/letter-access";
import { getPompomReturnMessage } from "@/lib/pompom";
import { parseReaction } from "@/lib/reactions";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your letters | Dear 2027",
};

interface ResultPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aiError?: string; welcomeEmail?: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatShortStampDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

async function ResultContent({ params, searchParams }: ResultPageProps) {
  await connection();
  const { id } = await params;
  const { aiError, welcomeEmail } = await searchParams;

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    redirect("/");
  }

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const supabase = getSupabaseServerClient();

  const { data: writer, error: writerError } = await supabase
    .from("writers")
    .select("id, name, frequency, avatar, intro_subject, intro_body")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (writerError || !writer) {
    notFound();
  }

  const { data: letters, error: lettersError } = await supabase
    .from("letters")
    .select("id, send_date, subject, body, reaction")
    .eq("writer_id", writer.id)
    .order("send_date", { ascending: true });

  if (lettersError || !letters) {
    notFound();
  }

  const todayKolkata = getTodayInKolkata();
  const returnMessage = getPompomReturnMessage(
    letters.map((l) => l.send_date),
    todayKolkata
  );
  const hasIntro = Boolean(writer.intro_subject && writer.intro_body);
  const fallbackLetter = letters.find((letter) => letter.subject && letter.body);
  const previewSubject = hasIntro
    ? writer.intro_subject
    : (fallbackLetter?.subject ?? null);
  const previewBody = hasIntro
    ? writer.intro_body
    : (fallbackLetter?.body ?? null);
  const unlockedLetter = letters.find(
    (letter) =>
      letter.send_date <= todayKolkata && Boolean(letter.subject && letter.body)
  );
  const avatarFile = parseStoredAvatar(writer.avatar);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5 sm:max-w-2xl sm:gap-7">
      <WelcomeEmailPopup
        writerId={writer.id}
        shouldShow={welcomeEmail === "1"}
      />
      <header className="w-full border-[3px] border-[#23395D] bg-[#DCE8F5] px-4 py-3 text-center shadow-[4px_4px_0_#23395D] sm:px-10 sm:py-7 sm:shadow-[6px_6px_0_#23395D]">
        <HandDrawnTitle className="text-2xl sm:text-5xl">
          Your 2027 letters are scheduled
        </HandDrawnTitle>
        <p className="mt-1.5 font-sans text-xs font-semibold text-[#23395D] sm:mt-2.5 sm:text-base">
          Hang tight, {writer.name}! {letters.length} letters are stamped and
          waiting for their turn.
        </p>
      </header>

      <PompomCompanion returnMessage={returnMessage} />

      <EnvelopeReveal
        writerId={writer.id}
        previewLetterId={unlockedLetter?.id ?? null}
        previewReaction={parseReaction(unlockedLetter?.reaction)}
        isPreviewUnlocked={Boolean(unlockedLetter)}
        subject={previewSubject}
        body={previewBody}
        sendDateLabel={
          !hasIntro && fallbackLetter
            ? formatShortStampDate(fallbackLetter.send_date)
            : null
        }
        aiError={Boolean(aiError)}
        avatarFile={avatarFile}
      />

      <section aria-labelledby="schedule-heading" className="w-full">
        <h2
          id="schedule-heading"
          className="mb-1.5 inline-block border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-0.5 font-display text-xl text-[#23395D] shadow-[3px_3px_0_#23395D]"
        >
          Delivery stamps
        </h2>
        <p className="mb-2.5 font-sans text-xs font-semibold text-[#23395D] sm:text-sm">
          These are the dates when you&apos;ll be receiving your dose of
          reassurance from Pompom in your inbox.
        </p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {letters.map((letter) => (
            <div
              key={letter.id}
              className="flex flex-col items-center justify-center border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] px-1.5 py-2 text-center shadow-[2px_2px_0_#23395D]"
            >
              <span className="font-sans text-xs font-extrabold text-[#1E1B18] sm:text-sm">
                {formatShortStampDate(letter.send_date)}
              </span>
              <span className="font-sans text-[10px] font-bold text-[#E4483A]">
                {letter.send_date.slice(0, 4)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function WriteResultPage(props: ResultPageProps) {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center px-5 py-6 text-[#1E1B18] sm:px-6 sm:py-10">
      <nav
        aria-label="Page actions"
        className="mb-4 flex w-full max-w-md flex-wrap items-center justify-between gap-2 sm:mb-6 sm:max-w-2xl"
      >
        <Link
          href="/"
          className="rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#DCE8F5]"
        >
          Home
        </Link>
        <div className="flex items-center gap-2">
          {process.env.NODE_ENV === "development" && <ResetNoteButton />}
          <SignOutButton />
        </div>
      </nav>

      <Suspense
        fallback={
          <p className="font-sans text-sm font-bold text-[#1E1B18]">
            Loading your preview...
          </p>
        }
      >
        <ResultContent
          params={props.params}
          searchParams={props.searchParams}
        />
      </Suspense>

      <CreatorSupportLink className="mt-8" />
    </main>
  );
}
