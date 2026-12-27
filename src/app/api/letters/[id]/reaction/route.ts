import { NextResponse } from "next/server";
import { isFirstPreviewLetter, loadAuthorizedLetter } from "@/lib/letter-access";
import { isValidReaction } from "@/lib/reactions";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await loadAuthorizedLetter(id);

  if (access.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (access.status === "not_found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (access.status === "sealed") {
    const allowedPreview = await isFirstPreviewLetter(access.writerId, id);
    if (!allowedPreview) {
      return NextResponse.json(
        { error: "This letter is still sealed." },
        { status: 403 }
      );
    }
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

  const supabase = getSupabaseServerClient();
  const { error: updateError } = await supabase
    .from("letters")
    .update({
      reaction: body.reaction,
      reacted_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("writer_id", access.writerId);

  if (updateError) {
    console.error("Failed to save letter reaction:", updateError);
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
