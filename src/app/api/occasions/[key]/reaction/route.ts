import { NextResponse } from "next/server";
import { getOccasionByKey } from "@/lib/occasions";
import { isValidReaction } from "@/lib/reactions";
import { getTodayInKolkata } from "@/lib/letter-access";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const occasion = getOccasionByKey(key);
  if (!occasion) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  const { data: writer } = await supabase
    .from("writers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!writer) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: delivery } = await supabase
    .from("occasion_deliveries")
    .select("occasion_key")
    .eq("writer_id", writer.id)
    .eq("occasion_key", key)
    .maybeSingle();

  if (!delivery) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (occasion.date > getTodayInKolkata()) {
    return NextResponse.json(
      { error: "This letter is still sealed." },
      { status: 403 }
    );
  }

  let body: { reaction?: unknown };
  try {
    body = (await request.json()) as { reaction?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isValidReaction(body.reaction)) {
    return NextResponse.json(
      { error: "Please pick a valid reaction." },
      { status: 400 }
    );
  }

  const { error: updateError } = await supabase
    .from("occasion_deliveries")
    .update({
      reaction: body.reaction,
      reacted_at: new Date().toISOString(),
    })
    .eq("writer_id", writer.id)
    .eq("occasion_key", key);

  if (updateError) {
    console.error("Failed to save occasion reaction:", updateError);
    return NextResponse.json(
      { error: "Could not save your reaction right now." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, reaction: body.reaction },
    { status: 200 }
  );
}
