import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { parseStoredAvatar } from "@/lib/avatars";
import { sendLetterEmail, sendPompomOccasionEmail } from "@/lib/email";
import {
  buildBackupLetter,
  generateAllLetters,
  generateLetterForDelivery,
} from "@/lib/gemini";
import { getOccasionForDate } from "@/lib/occasions";
import { getSupabaseServerClient } from "@/lib/supabase";

export const maxDuration = 60;

const MAX_EMAILS_PER_RUN = 90;
const MAX_BACKFILL_WRITERS_PER_RUN = 2;
const MAX_BACKFILL_LETTERS_PER_WRITER = 6;
const TIME_BUDGET_MS = 45_000;
const CLAIM_TTL_MS = 60 * 60 * 1000; // 1 hour
const SEND_DELAY_MS = 120;

interface DueLetterRow {
  id: string;
  writer_id: string;
  send_date: string;
  subject: string | null;
  body: string | null;
  claimed_at: string | null;
  generation_attempts?: number | null;
  writers:
    | {
        id: string;
        name: string;
        email: string;
        note: string;
        avatar: unknown;
        confirmed: boolean;
        unsubscribed_at: string | null;
      }
    | Array<{
        id: string;
        name: string;
        email: string;
        note: string;
        avatar: unknown;
        confirmed: boolean;
        unsubscribed_at: string | null;
      }>;
}

function getTodayInKolkata(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!cronSecret || !authHeader) return false;

  const expected = `Bearer ${cronSecret}`;
  const providedBuf = Buffer.from(authHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  const todayKolkata = getTodayInKolkata(new Date(startedAt));
  const staleClaimCutoffIso = new Date(startedAt - CLAIM_TTL_MS).toISOString();

  try {
    const supabase = getSupabaseServerClient();

    const { data: dueLetters, error: queryError } = await supabase
      .from("letters")
      .select(
        "id, writer_id, send_date, subject, body, claimed_at, generation_attempts, writers!inner(id, name, email, note, avatar, confirmed, unsubscribed_at)"
      )
      .lte("send_date", todayKolkata)
      .is("sent_at", null)
      .eq("writers.confirmed", true)
      .is("writers.unsubscribed_at", null)
      .or(`claimed_at.is.null,claimed_at.lt.${staleClaimCutoffIso}`)
      .order("send_date", { ascending: true })
      .limit(250);

    if (queryError) {
      console.error("Cron query error:", queryError);
      return NextResponse.json(
        { error: "Failed to query due letters." },
        { status: 500 }
      );
    }

    const rows = (dueLetters ?? []) as DueLetterRow[];
    const seenWriterIds = new Set<string>();

    let sentCount = 0;
    let failedCount = 0;
    let attemptedCount = 0;

    for (const row of rows) {
      if (attemptedCount >= MAX_EMAILS_PER_RUN) break;
      if (Date.now() - startedAt >= TIME_BUDGET_MS) break;

      const writer = Array.isArray(row.writers) ? row.writers[0] : row.writers;
      if (!writer || !writer.confirmed || writer.unsubscribed_at) continue;

      // At most one letter per writer per run
      if (seenWriterIds.has(writer.id)) continue;
      seenWriterIds.add(writer.id);

      const claimNowIso = new Date().toISOString();
      const { data: claimedRow, error: claimError } = await supabase
        .from("letters")
        .update({ claimed_at: claimNowIso })
        .eq("id", row.id)
        .is("sent_at", null)
        .or(`claimed_at.is.null,claimed_at.lt.${staleClaimCutoffIso}`)
        .select("id")
        .maybeSingle();

      if (claimError || !claimedRow) {
        continue;
      }

      attemptedCount += 1;

      let subject = row.subject?.trim() ?? "";
      let body = row.body?.trim() ?? "";

      const { data: writerLetters } = await supabase
        .from("letters")
        .select("id, send_date, subject, body")
        .eq("writer_id", writer.id)
        .order("send_date", { ascending: true });

      const ordered = (writerLetters ?? []) as Array<{
        id: string;
        send_date: string;
        subject: string | null;
        body: string | null;
      }>;
      const currentIndex = ordered.findIndex((l) => l.id === row.id);
      const totalLetters = ordered.length > 0 ? ordered.length : 1;
      const letterNumber = currentIndex >= 0 ? currentIndex + 1 : 1;

      if (!subject || !body) {
        const previousLetters =
          currentIndex > 0
            ? ordered
                .slice(0, currentIndex)
                .filter(
                  (l): l is { id: string; send_date: string; subject: string; body: string } =>
                    Boolean(l.subject?.trim() && l.body?.trim())
                )
                .map((l) => ({
                  sendDate: l.send_date,
                  subject: l.subject,
                  body: l.body,
                }))
            : [];

        const generated = await generateLetterForDelivery({
          name: writer.name,
          note: writer.note,
          sendDate: row.send_date,
          letterNumber,
          totalLetters,
          previousLetters,
        });

        const attempts = (row.generation_attempts ?? 0) + 1;

        if (generated.ok) {
          subject = generated.subject;
          body = generated.body;

          const { error: saveTextError } = await supabase
            .from("letters")
            .update({ subject, body })
            .eq("id", row.id);

          if (saveTextError) {
            console.error(
              `Failed to save generated text for letter ${row.id}:`,
              saveTextError
            );
          }
        } else if (attempts <= 2) {
          failedCount += 1;
          console.warn(
            `Gemini generation failed for letter ${row.id} (attempt ${attempts}/2); will retry next day.`
          );
          await supabase
            .from("letters")
            .update({ generation_attempts: attempts, claimed_at: null })
            .eq("id", row.id)
            .is("sent_at", null);
          continue;
        } else {
          const backup = buildBackupLetter({
            name: writer.name,
            note: writer.note,
          });
          subject = backup.subject;
          body = backup.body;
          console.warn(
            `Using backup letter for letter ${row.id} after ${attempts - 1} failed days.`
          );
          await supabase
            .from("letters")
            .update({ subject, body, generation_attempts: attempts })
            .eq("id", row.id);
        }
      }

      const sendResult = await sendLetterEmail({
        to: writer.email,
        subject,
        body,
        sendDate: row.send_date,
        letterNumber,
        totalLetters,
        writerId: writer.id,
        letterId: row.id,
        avatarFile: parseStoredAvatar(writer.avatar),
        idempotencyKey: row.id,
      });

      if (sendResult.ok) {
        sentCount += 1;
        const { error: markSentError } = await supabase
          .from("letters")
          .update({ sent_at: new Date().toISOString() })
          .eq("id", row.id);

        if (markSentError) {
          console.error(
            `Email sent but failed to set sent_at for letter ${row.id}:`,
            markSentError
          );
        }
      } else {
        failedCount += 1;
        console.error(
          `Failed to send letter ${row.id}: ${sendResult.error}`
        );
        // Release claim so it can be retried on the next run
        await supabase
          .from("letters")
          .update({ claimed_at: null })
          .eq("id", row.id)
          .is("sent_at", null);
      }

      if (attemptedCount < MAX_EMAILS_PER_RUN) {
        await sleep(SEND_DELAY_MS);
      }
    }

    let occasionsSent = 0;
    const occasion = getOccasionForDate(todayKolkata);

    if (
      occasion &&
      attemptedCount < MAX_EMAILS_PER_RUN &&
      Date.now() - startedAt < TIME_BUDGET_MS
    ) {
      const [{ data: activeWriters }, { data: alreadySent }] =
        await Promise.all([
          supabase
            .from("writers")
            .select("id, name, email, avatar")
            .eq("confirmed", true)
            .is("unsubscribed_at", null)
            .limit(200),
          supabase
            .from("occasion_deliveries")
            .select("writer_id")
            .eq("occasion_key", occasion.key),
        ]);

      const sentWriterIds = new Set(
        ((alreadySent ?? []) as Array<{ writer_id: string }>).map(
          (row) => row.writer_id
        )
      );

      for (const writer of (activeWriters ?? []) as Array<{
        id: string;
        name: string;
        email: string;
        avatar: unknown;
      }>) {
        if (attemptedCount >= MAX_EMAILS_PER_RUN) break;
        if (Date.now() - startedAt >= TIME_BUDGET_MS) break;
        if (sentWriterIds.has(writer.id)) continue;

        attemptedCount += 1;
        const result = await sendPompomOccasionEmail({
          to: writer.email,
          name: writer.name,
          occasion,
          writerId: writer.id,
          avatarFile: parseStoredAvatar(writer.avatar),
        });

        if (result.ok) {
          occasionsSent += 1;
          await supabase.from("occasion_deliveries").insert({
            writer_id: writer.id,
            occasion_key: occasion.key,
          });
        } else {
          console.error(
            `Failed to send occasion ${occasion.key} to writer ${writer.id}:`,
            result.error
          );
        }

        if (attemptedCount < MAX_EMAILS_PER_RUN) {
          await sleep(SEND_DELAY_MS);
        }
      }
    }

    let backfilledWriters = 0;
    let backfilledLetters = 0;

    if (Date.now() - startedAt < TIME_BUDGET_MS) {
      const { data: emptyFutureLetters, error: backfillQueryError } =
        await supabase
          .from("letters")
          .select(
            "id, writer_id, send_date, subject, body, writers!inner(id, name, note, confirmed, unsubscribed_at)"
          )
          .gt("send_date", todayKolkata)
          .is("sent_at", null)
          .is("subject", null)
          .is("body", null)
          .eq("writers.confirmed", true)
          .is("writers.unsubscribed_at", null)
          .order("send_date", { ascending: true })
          .limit(100);

      if (backfillQueryError) {
        console.error("Cron backfill query error:", backfillQueryError);
      } else if (emptyFutureLetters && emptyFutureLetters.length > 0) {
        const byWriter = new Map<
          string,
          {
            name: string;
            note: string;
            rows: Array<{ id: string; send_date: string }>;
          }
        >();

        for (const row of emptyFutureLetters as DueLetterRow[]) {
          if (row.subject?.trim() || row.body?.trim()) continue;
          const writer = Array.isArray(row.writers)
            ? row.writers[0]
            : row.writers;
          if (!writer || !writer.confirmed || writer.unsubscribed_at) continue;

          const existing = byWriter.get(writer.id);
          if (existing) {
            if (existing.rows.length < MAX_BACKFILL_LETTERS_PER_WRITER) {
              existing.rows.push({ id: row.id, send_date: row.send_date });
            }
          } else if (byWriter.size < MAX_BACKFILL_WRITERS_PER_RUN) {
            byWriter.set(writer.id, {
              name: writer.name,
              note: writer.note,
              rows: [{ id: row.id, send_date: row.send_date }],
            });
          }
        }

        for (const [writerId, group] of byWriter.entries()) {
          const remainingBudgetMs = TIME_BUDGET_MS - (Date.now() - startedAt);
          if (remainingBudgetMs <= 5_000) break;

          const batch = await generateAllLetters({
            name: group.name,
            note: group.note,
            sendDates: group.rows.map((r) => r.send_date),
            totalBudgetMs: remainingBudgetMs,
          });

          if (!batch.ok) {
            console.warn(
              `Cron backfill batch failed for writer ${writerId}: ${batch.error}`
            );
            continue;
          }

          backfilledWriters += 1;
          const byDate = new Map(
            batch.letters.map((item) => [item.sendDate, item])
          );

          for (const row of group.rows) {
            const item = byDate.get(row.send_date);
            if (!item) continue;

            const { error: fillError } = await supabase
              .from("letters")
              .update({ subject: item.subject, body: item.body })
              .eq("id", row.id)
              .is("subject", null)
              .is("body", null);

            if (fillError) {
              console.error(
                `Cron backfill save failed for letter ${row.id}:`,
                fillError
              );
            } else {
              backfilledLetters += 1;
            }
          }
        }
      }
    }

    const { count: remainingCount } = await supabase
      .from("letters")
      .select("id, writers!inner(id)", { count: "exact", head: true })
      .lte("send_date", todayKolkata)
      .is("sent_at", null)
      .eq("writers.confirmed", true)
      .is("writers.unsubscribed_at", null);

    const remaining = remainingCount ?? 0;

    console.info(
      `Cron send-letters (${todayKolkata}): sent=${sentCount}, failed=${failedCount}, remaining=${remaining}, occasionsSent=${occasionsSent}, backfilledWriters=${backfilledWriters}, backfilledLetters=${backfilledLetters}, elapsedMs=${Date.now() - startedAt}`
    );

    return NextResponse.json(
      {
        today: todayKolkata,
        sent: sentCount,
        failed: failedCount,
        remaining,
        occasionsSent,
        backfilledWriters,
        backfilledLetters,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Unexpected error in GET /api/cron/send-letters:", err);
    return NextResponse.json(
      { error: "Cron job failed." },
      { status: 500 }
    );
  }
}
