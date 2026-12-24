import { NextResponse } from "next/server";
import { generatePreviewLetter } from "@/lib/gemini";
import { scheduleDatesThrough2027 } from "@/lib/schedule";
import { getSupabaseServerClient } from "@/lib/supabase";
import { validateWriteInput } from "@/lib/validation";

export const maxDuration = 60;

export async function POST(request: Request) {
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

  const { name, email, note, frequency } = validation.data;

  try {
    const supabase = getSupabaseServerClient();

    // Check if email already exists; if so, do not create a second record
    // and do not reveal anything about the existing record.
    const { data: existingWriter, error: lookupError } = await supabase
      .from("writers")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (lookupError) {
      console.error("Supabase lookup error:", lookupError);
      return NextResponse.json(
        { error: "Unable to process your request right now." },
        { status: 500 }
      );
    }

    if (existingWriter) {
      return NextResponse.json({ status: "submitted" }, { status: 200 });
    }

    const { data: writer, error: insertWriterError } = await supabase
      .from("writers")
      .insert({
        name,
        email,
        note,
        frequency,
        avatar: {},
        confirmed: false,
      })
      .select("id")
      .single();

    if (insertWriterError) {
      // Handle race condition on unique email constraint without revealing it
      if (insertWriterError.code === "23505") {
        return NextResponse.json({ status: "submitted" }, { status: 200 });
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

    const firstLetter = insertedLetters[0];
    const preview = await generatePreviewLetter({
      name,
      note,
      sendDate: firstLetter.send_date,
    });

    if (preview.ok) {
      const { error: updateLetterError } = await supabase
        .from("letters")
        .update({
          subject: preview.subject,
          body: preview.body,
        })
        .eq("id", firstLetter.id);

      if (updateLetterError) {
        console.error("Supabase preview letter update error:", updateLetterError);
      }
    }

    return NextResponse.json(
      {
        status: "created",
        writerId: writer.id,
        aiError: preview.ok ? null : preview.error,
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
