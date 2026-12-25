import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ResetNoteButton } from "@/components/ResetNoteButton";
import { SignOutButton } from "@/components/SignOutButton";
import { getAvatarSrc, parseStoredAvatar } from "@/lib/avatars";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ResultPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aiError?: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ResultContent({ params, searchParams }: ResultPageProps) {
  await connection();
  const { id } = await params;
  const { aiError } = await searchParams;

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
    .select("id, name, frequency, avatar")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (writerError || !writer) {
    notFound();
  }

  const { data: letters, error: lettersError } = await supabase
    .from("letters")
    .select("id, send_date, subject, body")
    .eq("writer_id", writer.id)
    .order("send_date", { ascending: true });

  if (lettersError || !letters) {
    notFound();
  }

  const previewLetter = letters.find((letter) => letter.subject && letter.body);
  const avatarFile = parseStoredAvatar(writer.avatar);

  return (
    <>
      <h1>Your Letter Preview</h1>
      {avatarFile && (
        <Image
          src={getAvatarSrc(avatarFile)}
          alt="Your chosen avatar"
          width={80}
          height={80}
          className="h-20 w-20 rounded-full object-cover"
        />
      )}
      <p>
        Saved for {writer.name} ({writer.frequency} schedule, {letters.length}{" "}
        letters scheduled through 2027).
      </p>

      <section aria-labelledby="preview-heading">
        <h2 id="preview-heading">First Letter Preview</h2>
        {previewLetter ? (
          <article>
            <p>
              <strong>Scheduled date:</strong> {previewLetter.send_date}
            </p>
            <p>
              <strong>Subject:</strong> {previewLetter.subject}
            </p>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
              {previewLetter.body}
            </pre>
          </article>
        ) : (
          <p role="status">
            {aiError
              ? "Your note and schedule were saved, but the AI preview could not be generated right now. Your letters will still be generated at send time."
              : "No preview letter is available yet. Your letters will be generated at send time."}
          </p>
        )}
      </section>

      <section aria-labelledby="schedule-heading">
        <h2 id="schedule-heading">Scheduled Dates</h2>
        <ul>
          {letters.map((letter) => (
            <li key={letter.id}>{letter.send_date}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function WriteResultPage(props: ResultPageProps) {
  return (
    <main>
      <p>
        <Link href="/">Home</Link>
      </p>
      <SignOutButton />
      {process.env.NODE_ENV === "development" && <ResetNoteButton />}
      <Suspense fallback={<p>Loading your preview...</p>}>
        <ResultContent
          params={props.params}
          searchParams={props.searchParams}
        />
      </Suspense>
    </main>
  );
}
