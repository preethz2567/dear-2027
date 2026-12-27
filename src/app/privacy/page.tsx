import type { Metadata } from "next";
import Link from "next/link";
import { GinghamTape } from "@/components/GinghamTape";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";

export const metadata: Metadata = {
  title: "Privacy Policy | Dear 2027",
  description:
    "How Dear 2027 stores your notes, processes letters with Google's AI, and lets you delete your data.",
};

export default function PrivacyPage() {
  return (
    <main className="bg-floral-white flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden px-4 py-12 text-[#1E1B18] sm:px-8">
      <article className="relative w-full max-w-2xl border-[3px] border-[#23395D] bg-[#F2F7FC] px-6 pb-9 pt-10 shadow-[6px_6px_0_#23395D] sm:px-10 sm:pb-10 sm:pt-11">
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <GinghamTape />
        </div>

        <div className="text-center">
          <HandDrawnTitle className="text-4xl sm:text-5xl">
            Privacy Policy
          </HandDrawnTitle>
          <p className="mt-2 text-sm font-bold text-[#23395D]">
            Last updated: December 27, 2026
          </p>
        </div>

        <div className="mt-6 space-y-5 border-2 border-[#23395D] bg-[#FFFAF0] p-5 text-sm leading-relaxed text-[#1E1B18] sm:p-6 sm:text-base">
          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              What we store
            </h2>
            <p className="mt-1">
              When you sign in with Google and write a note on Dear 2027, we
              store your name, email address, Google account user ID, the note
              you write, your chosen delivery schedule (monthly or random), your
              chosen avatar, the scheduled letters generated for you, and any
              reaction you pick for a letter (along with when you reacted).
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              How your note is processed
            </h2>
            <p className="mt-1">
              Your note is processed by <strong>Google&apos;s AI</strong>{" "}
              (Gemini API) to write your letters in your voice and language.
              Please do not include sensitive personal, medical, financial, or
              confidential details in your note.
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              Services we use
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Supabase</strong> for authentication and database storage.
              </li>
              <li>
                <strong>Vercel</strong> for hosting the app and running the daily
                letter-delivery schedule.
              </li>
              <li>
                <strong>Resend</strong> for delivering your scheduled emails.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">
              How to delete your data
            </h2>
            <p className="mt-1">
              Every email we send includes an unsubscribe link that works
              without logging in. On that page, you can unsubscribe from future
              emails or permanently delete your writer record and all scheduled
              letters.
            </p>
            <p className="mt-2">
              You can also ask us to delete your data at any time by emailing{" "}
              <a
                href="mailto:preethidurgaprasad@gmail.com"
                className="font-bold text-[#23395D] underline"
              >
                preethidurgaprasad@gmail.com
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="font-hand text-2xl text-[#23395D]">Contact</h2>
            <p className="mt-1">
              Questions or deletion requests? Email{" "}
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
          <Link href="/terms" className="underline hover:text-[#1E1B18]">
            Terms of Service
          </Link>
        </div>
      </article>
    </main>
  );
}
