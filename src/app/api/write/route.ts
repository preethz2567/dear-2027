import { after, NextResponse } from "next/server";
import { sendWelcomeEmail } from "@/lib/email";
import {
  generateAllLetters,
  generateIntroPreviewLetter,
} from "@/lib/gemini";
import { scheduleDatesThrough2027 } from "@/lib/schedule";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateWriteInput } from "@/lib/validation";

export const maxDuration = 300;

export async function POST(request: Request) {
  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabaseAuth.auth.getUser();

  if (authError || !user || !user.email) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const validation = validateWriteInput(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const { name, note, frequency, avatar } = validation.data;
  const email = user.email.trim().toLowerCase();

  try {
    const supabase = getSupabaseServerClient();

    // One writer per auth user; if they already have a note, send them to it.
    const { data: existingByUser, error: userLookupError } = await supabase
      .from("writers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (userLookupError) {
      console.error("Supabase user lookup error:", userLookupError);
      return NextResponse.json(
        { error: "Unable to process your request right now." },
        { status: 500 }
      );
    }

    if (existingByUser) {
      return NextResponse.json(
        { status: "existing", writerId: existingByUser.id },
        { status: 200 }
      );
    }

    // Also guard against a pre-auth row with the same email.
    const { data: existingByEmail, error: emailLookupError } = await supabase
      .from("writers")
      .select("id, user_id")
      .eq("email", email)
      .maybeSingle();

    if (emailLookupError) {
      console.error("Supabase email lookup error:", emailLookupError);
      return NextResponse.json(
        { error: "Unable to process your request right now." },
        { status: 500 }
      );
    }

    if (existingByEmail) {
      if (!existingByEmail.user_id) {
        await supabase
          .from("writers")
          .update({ user_id: user.id, confirmed: true })
          .eq("id", existingByEmail.id);
        return NextResponse.json(
          { status: "existing", writerId: existingByEmail.id },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const { data: writer, error: insertWriterError } = await supabase
      .from("writers")
      .insert({
        user_id: user.id,
        name,
        email,
        note,
        frequency,
        avatar: { file: avatar },
        confirmed: true,
      })
      .select("id")
      .single();

    if (insertWriterError) {
      if (insertWriterError.code === "23505") {
        const { data: racedWriter } = await supabase
          .from("writers")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (racedWriter) {
          return NextResponse.json(
            { status: "existing", writerId: racedWriter.id },
            { status: 200 }
          );
        }
      }
      console.error("Supabase writer insert error:", insertWriterError);
      return NextResponse.json(
        { error: "Unable to save your note right now." },
        { status: 500 }
      );
    }

    const scheduledDates = scheduleDatesThrough2027(frequency);
    const letterRows = scheduledDates.map((sendDate) => ({
      writer_id: writer.id,
      send_date: sendDate,
    }));

    const { data: insertedLetters, error: insertLettersError } = await supabase
      .from("letters")
      .insert(letterRows)
      .select("id, send_date")
      .order("send_date", { ascending: true });

    if (insertLettersError || !insertedLetters || insertedLetters.length === 0) {
      console.error("Supabase letters insert error:", insertLettersError);
      return NextResponse.json(
        { error: "Unable to schedule your letters right now." },
        { status: 500 }
      );
    }

    const intro = await generateIntroPreviewLetter({ name, note });

    if (intro.ok) {
      const { error: updateWriterError } = await supabase
        .from("writers")
        .update({
          intro_subject: intro.subject,
          intro_body: intro.body,
        })
        .eq("id", writer.id);

      if (updateWriterError) {
        console.error(
          "Supabase intro preview update error:",
          updateWriterError
        );
      }
    }

    const welcomeResult = await sendWelcomeEmail({
      to: email,
      name,
      note,
      previewSubject: intro.ok ? intro.subject : null,
      previewBody: intro.ok ? intro.body : null,
      previewSendDate: insertedLetters[0].send_date,
      writerId: writer.id,
      avatarFile: avatar,
    });

    if (!welcomeResult.ok) {
      console.error(
        "Welcome email failed (signup still succeeded):",
        welcomeResult.error
      );
    }

    after(async () => {
      try {
        const bgSupabase = getSupabaseServerClient();

        if (!intro.ok) {
          const retryIntro = await generateIntroPreviewLetter({ name, note });
          if (retryIntro.ok) {
            await bgSupabase
              .from("writers")
              .update({
                intro_subject: retryIntro.subject,
                intro_body: retryIntro.body,
              })
              .eq("id", writer.id)
              .is("intro_body", null);
          }
        }

        const batch = await generateAllLetters({
          name,
          note,
          sendDates: insertedLetters.map((l) => l.send_date),
        });
        if (!batch.ok) return;

        const byDate = new Map(
          batch.letters.map((item) => [item.sendDate, item])
        );

        for (const row of insertedLetters) {
          const item = byDate.get(row.send_date);
          if (!item) continue;
          await bgSupabase
            .from("letters")
            .update({ subject: item.subject, body: item.body })
            .eq("id", row.id)
            .is("subject", null);
        }
      } catch (bgErr) {
        console.error("Background letter batch generation error:", bgErr);
      }
    });

    return NextResponse.json(
      {
        status: "created",
        writerId: writer.id,
        aiError: intro.ok ? null : intro.error,
        welcomeEmailSent: welcomeResult.ok,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Unexpected error in POST /api/write:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
