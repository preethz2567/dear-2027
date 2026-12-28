import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import { ReactionIcon } from "@/components/ReactionIcon";
import { SignOutButton } from "@/components/SignOutButton";
import { isAdminUser, loadAdminDashboardData } from "@/lib/admin";
import { getReactionLabel, REACTION_OPTIONS } from "@/lib/reactions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin | Dear 2027",
};

function formatReactionTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function AdminContent() {
  await connection();

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!isAdminUser(user)) {
    notFound();
  }

  const data = await loadAdminDashboardData();

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <header className="border-[3px] border-[#23395D] bg-[#F2F7FC] px-5 py-5 text-center shadow-[5px_5px_0_#23395D] sm:px-8">
        <HandDrawnTitle className="text-3xl sm:text-5xl">
          Admin Overview
        </HandDrawnTitle>
        <p className="mt-2 font-sans text-sm font-semibold text-[#23395D]">
          Counts and letter reactions only. Notes and letter text are never
          shown.
        </p>
      </header>

      <section
        aria-label="Summary counts"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {[
          { label: "Writers", value: data.totalWriters },
          { label: "Letters", value: data.totalLetters },
          { label: "Sent", value: data.sentLetters },
          { label: "Reactions", value: data.totalReactions },
        ].map((stat) => (
          <div
            key={stat.label}
            className="border-[3px] border-[#23395D] bg-[#FFFAF0] px-4 py-4 text-center shadow-[4px_4px_0_#23395D]"
          >
            <p className="font-display text-3xl text-[#23395D]">{stat.value}</p>
            <p className="mt-1 font-sans text-xs font-extrabold uppercase tracking-wider text-[#E4483A]">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      <section
        aria-label="Reaction breakdown"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {REACTION_OPTIONS.map((option) => (
          <div
            key={option.key}
            className="flex flex-col items-center gap-1 border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-3 text-center shadow-[3px_3px_0_#23395D]"
          >
            <ReactionIcon reaction={option.key} className="h-6 w-6" />
            <span className="font-display text-2xl text-[#23395D]">
              {data.reactionCounts[option.key]}
            </span>
            <span className="font-sans text-xs font-bold text-[#1E1B18]">
              {option.label}
            </span>
          </div>
        ))}
      </section>

      <section
        aria-labelledby="recent-reactions-heading"
        className="border-[3px] border-[#23395D] bg-[#FFFAF0] p-4 shadow-[5px_5px_0_#23395D] sm:p-6"
      >
        <h2
          id="recent-reactions-heading"
          className="font-display text-2xl text-[#23395D]"
        >
          Recent reactions
        </h2>

        {data.reactions.length === 0 ? (
          <p className="mt-3 font-sans text-sm font-semibold text-[#23395D]">
            No reactions yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y-2 divide-[#23395D]/15">
            {data.reactions.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <ReactionIcon reaction={entry.reaction} className="h-7 w-7 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-extrabold text-[#23395D]">
                      {entry.writerName}
                      <span className="ml-2 rounded border border-[#23395D] bg-[#DCE8F5] px-1.5 py-0.5 text-[11px] font-bold text-[#23395D]">
                        {entry.label ??
                          `Letter ${entry.letterNumber} of ${entry.totalLetters}`}
                      </span>
                    </p>
                    <p className="font-sans text-xs font-bold text-[#1E1B18]">
                      {getReactionLabel(entry.reaction)}
                    </p>
                  </div>
                </div>
                <time
                  dateTime={entry.reactedAt}
                  className="font-sans text-xs font-semibold text-[#23395D]"
                >
                  {formatReactionTime(entry.reactedAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center px-4 py-6 text-[#1E1B18] sm:px-6 sm:py-10">
      <nav
        aria-label="Page actions"
        className="mb-6 flex w-full max-w-3xl items-center justify-between gap-2"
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
          <p className="font-sans text-sm font-bold text-[#23395D]">
            Loading...
          </p>
        }
      >
        <AdminContent />
      </Suspense>

      <CreatorSupportLink className="mt-8" />
    </main>
  );
}
