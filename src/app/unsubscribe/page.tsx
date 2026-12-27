import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CreatorSupportLink } from "@/components/CreatorSupportLink";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import { UnsubscribeActions } from "@/components/UnsubscribeActions";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

export const metadata: Metadata = {
  title: "Manage your letters | Dear 2027",
};

interface UnsubscribePageProps {
  searchParams: Promise<{ token?: string }>;
}

async function UnsubscribeContent({ searchParams }: UnsubscribePageProps) {
  await connection();
  const { token } = await searchParams;
  const writerId = token ? verifyUnsubscribeToken(token) : null;

  if (!token || !writerId) {
    return (
      <div className="space-y-4">
        <p role="alert" className="font-sans text-base font-bold text-[#E4483A]">
          This unsubscribe link is invalid or incomplete.
        </p>
        <Link
          href="/"
          className="inline-block rounded-lg border-2 border-[#23395D] bg-[#23395D] px-4 py-2 text-sm font-bold text-[#FFFAF0]"
        >
          Back home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="font-sans text-base font-semibold text-[#23395D]">
        Stop future letters to your inbox, or remove your note and data
        completely.
      </p>
      <UnsubscribeActions token={token} />
    </div>
  );
}

export default function UnsubscribePage(props: UnsubscribePageProps) {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center justify-center px-5 py-10 text-[#1E1B18]">
      <section className="w-full max-w-lg border-[3px] border-[#23395D] bg-[#FFFAF0] px-6 py-8 text-center shadow-[6px_6px_0_#23395D] sm:px-10 sm:py-10">
        <HandDrawnTitle className="mb-4 text-3xl sm:text-4xl">
          Manage your letters
        </HandDrawnTitle>
        <Suspense
          fallback={
            <p className="font-sans text-sm font-bold text-[#23395D]">
              Loading...
            </p>
          }
        >
          <UnsubscribeContent searchParams={props.searchParams} />
        </Suspense>

        <CreatorSupportLink className="mt-6" />
      </section>
    </main>
  );
}
