import { parseStoredAvatar, type AvatarFile } from "./avatars";
import { parseReaction, type LetterReaction } from "./reactions";
import { getSupabaseServerClient } from "./supabase";
import { createSupabaseServerClient } from "./supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getTodayInKolkata(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export type LetterAccessResult =
  | { status: "unauthenticated" }
  | { status: "not_found" }
  | {
      status: "sealed";
      writerId: string;
      sendDate: string;
    }
  | {
      status: "open";
      writerId: string;
      avatarFile: AvatarFile | null;
      sendDate: string;
      subject: string | null;
      body: string | null;
      reaction: LetterReaction | null;
    };

export async function loadAuthorizedLetter(
  id: string,
  todayKolkata: string = getTodayInKolkata()
): Promise<LetterAccessResult> {
  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    return { status: "unauthenticated" };
  }

  if (!UUID_REGEX.test(id)) {
    return { status: "not_found" };
  }

  const supabase = getSupabaseServerClient();
  const { data: letter, error } = await supabase
    .from("letters")
    .select(
      "id, send_date, subject, body, reaction, writer_id, writers!inner(id, user_id, name, avatar)"
    )
    .eq("id", id)
    .eq("writers.user_id", user.id)
    .maybeSingle();

  if (error || !letter) {
    return { status: "not_found" };
  }

  const writer = Array.isArray(letter.writers)
    ? letter.writers[0]
    : letter.writers;

  if (!writer || writer.user_id !== user.id) {
    return { status: "not_found" };
  }

  if (letter.send_date > todayKolkata) {
    return {
      status: "sealed",
      writerId: writer.id,
      sendDate: letter.send_date,
    };
  }

  return {
    status: "open",
    writerId: writer.id,
    avatarFile: parseStoredAvatar(writer.avatar),
    sendDate: letter.send_date,
    subject: letter.subject,
    body: letter.body,
    reaction: parseReaction(letter.reaction),
  };
}

export async function isFirstPreviewLetter(
  writerId: string,
  letterId: string
): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  const { data: firstLetter, error } = await supabase
    .from("letters")
    .select("id, subject, body")
    .eq("writer_id", writerId)
    .order("send_date", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !firstLetter) {
    return false;
  }

  return (
    firstLetter.id === letterId &&
    Boolean(firstLetter.subject?.trim() && firstLetter.body?.trim())
  );
}
