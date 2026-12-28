import type { User } from "@supabase/supabase-js";
import { getOccasionByKey } from "./occasions";
import {
  parseReaction,
  REACTION_OPTIONS,
  type LetterReaction,
} from "./reactions";
import { getSupabaseServerClient } from "./supabase";

export function isAdminUser(
  user: Pick<User, "email" | "email_confirmed_at"> | null | undefined,
  adminEmailEnv: string | undefined = process.env.ADMIN_EMAIL
): boolean {
  const adminEmail = adminEmailEnv?.trim().toLowerCase();
  if (!adminEmail || !user?.email || !user.email_confirmed_at) {
    return false;
  }
  return user.email.trim().toLowerCase() === adminEmail;
}

export interface AdminReactionEntry {
  id: string;
  writerName: string;
  letterNumber: number;
  totalLetters: number;
  label?: string;
  reaction: LetterReaction;
  reactedAt: string;
}

export interface AdminDashboardData {
  totalWriters: number;
  totalLetters: number;
  sentLetters: number;
  reactionCounts: Record<LetterReaction, number>;
  totalReactions: number;
  reactions: AdminReactionEntry[];
}

export async function loadAdminDashboardData(
  supabase = getSupabaseServerClient()
): Promise<AdminDashboardData> {
  const [
    { count: writersCount },
    { count: lettersCount },
    { count: sentCount },
    { data: reactedRows },
    occasionResult,
  ] = await Promise.all([
    supabase.from("writers").select("id", { count: "exact", head: true }),
    supabase.from("letters").select("id", { count: "exact", head: true }),
    supabase
      .from("letters")
      .select("id", { count: "exact", head: true })
      .not("sent_at", "is", null),
    supabase
      .from("letters")
      .select(
        "id, writer_id, send_date, reaction, reacted_at, writers!inner(id, name)"
      )
      .not("reaction", "is", null)
      .order("reacted_at", { ascending: false })
      .limit(200),
    supabase
      .from("occasion_deliveries")
      .select(
        "writer_id, occasion_key, sent_at, reaction, reacted_at, writers!inner(id, name)"
      )
      .not("reaction", "is", null)
      .order("reacted_at", { ascending: false })
      .limit(100),
  ]);
  const reactedOccasionRows = occasionResult?.data ?? [];

  const rows = (reactedRows ?? []) as Array<{
    id: string;
    writer_id: string;
    send_date: string;
    reaction: string | null;
    reacted_at: string | null;
    writers: { id: string; name: string } | Array<{ id: string; name: string }>;
  }>;

  const writerIds = Array.from(new Set(rows.map((r) => r.writer_id)));
  const letterOrderMap = new Map<string, string[]>();

  if (writerIds.length > 0) {
    const { data: scheduleRows } = await supabase
      .from("letters")
      .select("id, writer_id, send_date")
      .in("writer_id", writerIds)
      .order("send_date", { ascending: true });

    for (const item of (scheduleRows ?? []) as Array<{
      id: string;
      writer_id: string;
    }>) {
      const list = letterOrderMap.get(item.writer_id) ?? [];
      list.push(item.id);
      letterOrderMap.set(item.writer_id, list);
    }
  }

  const reactionCounts: Record<LetterReaction, number> = {
    loved_it: 0,
    made_me_smile: 0,
    needed_this: 0,
    not_quite_me: 0,
  };
  for (const option of REACTION_OPTIONS) {
    reactionCounts[option.key] = 0;
  }

  const reactions: AdminReactionEntry[] = [];
  for (const row of rows) {
    const reaction = parseReaction(row.reaction);
    if (!reaction) continue;
    reactionCounts[reaction] += 1;

    const writer = Array.isArray(row.writers) ? row.writers[0] : row.writers;
    const orderedIds = letterOrderMap.get(row.writer_id) ?? [];
    const idx = orderedIds.indexOf(row.id);

    reactions.push({
      id: row.id,
      writerName: writer?.name ?? "Writer",
      letterNumber: idx >= 0 ? idx + 1 : 1,
      totalLetters: orderedIds.length > 0 ? orderedIds.length : 1,
      reaction,
      reactedAt: row.reacted_at ?? row.send_date,
    });
  }

  const occasionRows = (reactedOccasionRows ?? []) as Array<{
    writer_id: string;
    occasion_key: string;
    sent_at: string;
    reaction: string | null;
    reacted_at: string | null;
    writers: { id: string; name: string } | Array<{ id: string; name: string }>;
  }>;

  for (const row of occasionRows) {
    const reaction = parseReaction(row.reaction);
    if (!reaction) continue;
    reactionCounts[reaction] += 1;

    const writer = Array.isArray(row.writers) ? row.writers[0] : row.writers;
    const occasion = getOccasionByKey(row.occasion_key);

    reactions.push({
      id: `occasion-${row.writer_id}-${row.occasion_key}`,
      writerName: writer?.name ?? "Writer",
      letterNumber: 0,
      totalLetters: 0,
      label: occasion?.title ?? row.occasion_key,
      reaction,
      reactedAt: row.reacted_at ?? row.sent_at,
    });
  }

  reactions.sort((a, b) => b.reactedAt.localeCompare(a.reactedAt));

  return {
    totalWriters: writersCount ?? 0,
    totalLetters: lettersCount ?? 0,
    sentLetters: sentCount ?? 0,
    reactionCounts,
    totalReactions: reactions.length,
    reactions,
  };
}
