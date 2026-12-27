import type { Metadata } from "next";
import Link from "next/link";
import { GinghamTape } from "@/components/GinghamTape";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";

export const metadata: Metadata = {
  title: "Terms of Service | Dear 2027",
  description: "Terms of Service for Dear 2027.",
};

export default function TermsPage() {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden px-4 py-12 text-[#1E1B18] sm:px-8">
      <article className="relative w-full max-w-2xl border-[3px] border-[#23395D] bg-[#F2F7FC] px-6 pb-9 pt-10 shadow-[6px_6px_0_#23395D] sm:px-10 sm:pb-10 sm:pt-11">
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <GinghamTape />
        </div>

        <div className="text-center">
          <HandDrawnTitle className="text-4xl sm:text-5xl">
            Terms of Service
          </HandDrawnTitle>
          <p className="mt-2 text-sm font-bold text-[#23395D]">
            Last updated: December 27, 2026
          </p>
        </div>

        <div className="mt-6 space-y-5 border-2 border-[#23395D] bg-[#FFFAF0] p-5 text-sm leading-relaxed text-[#1E1B18] sm:p-6 sm:text-base">
          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              Using Dear 2027
            </h2>
            <p className="mt-1">
              Dear 2027 lets you write a personal note and receive AI-written
              letters from your past self by email through 2027. It is offered
              for personal, non-commercial use.
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              Your content and AI-generated letters
            </h2>
            <p className="mt-1">
              You keep ownership of the note you write. By submitting a note,
              you ask us to process it with Google&apos;s AI (Gemini API) to
              generate and email your scheduled letters. Do not submit illegal,
              abusive, or sensitive confidential information.
            </p>
            <p className="mt-2">
              Letters are generated automatically and may occasionally be
              imperfect. If a note indicates serious distress, we may send a
              gentle support message instead of a regular letter.
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              Availability &amp; deletion
            </h2>
            <p className="mt-1">
              We aim to deliver every scheduled letter on time, though email
              delivery and third-party AI services are provided on an
              &ldquo;as-is&rdquo; basis without guaranteed uptime. You can
              unsubscribe or delete your data anytime from any email we send, or
              by contacting us.
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">Contact</h2>
            <p className="mt-1">
              Questions about these terms? Email{" "}
              <a
                href="mailto:preethidurgaprasad@gmail.com"
                className="font-bold text-[#23395D] underline"
              >
                preethidurgaprasad@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-6 flex justify-center gap-4 text-sm font-bold text-[#23395D]">
          <Link href="/" className="underline hover:text-[#1E1B18]">
            Back to home
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="underline hover:text-[#1E1B18]">
            Privacy Policy
          </Link>
        </div>
      </article>
    </main>
  );
}
