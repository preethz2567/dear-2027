import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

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

  const record =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  const token = typeof record.token === "string" ? record.token : "";
  const action = record.action;

  if (action !== "unsubscribe" && action !== "delete") {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const writerId = verifyUnsubscribeToken(token);
  if (!writerId) {
    return NextResponse.json(
      { error: "Invalid or expired unsubscribe link." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseServerClient();

    if (action === "delete") {
      const { error } = await supabase
        .from("writers")
        .delete()
        .eq("id", writerId);

      if (error) {
        console.error("Unsubscribe delete error:", error);
        return NextResponse.json(
          { error: "Unable to delete your data right now." },
          { status: 500 }
        );
      }

      return NextResponse.json({ status: "deleted" }, { status: 200 });
    }

    const { error } = await supabase
      .from("writers")
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq("id", writerId);

    if (error) {
      console.error("Unsubscribe update error:", error);
      return NextResponse.json(
        { error: "Unable to unsubscribe right now." },
        { status: 500 }
      );
    }

    return NextResponse.json({ status: "unsubscribed" }, { status: 200 });
  } catch (err) {
    console.error("Unexpected error in POST /api/unsubscribe:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
