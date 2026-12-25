import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const supabaseAuth = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabaseAuth.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const supabase = getSupabaseServerClient();
    const { error } = await supabase
      .from("writers")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      console.error("Dev reset error:", error);
      return NextResponse.json(
        { error: "Unable to reset your note." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("Unexpected error in POST /api/dev/reset:", err);
    return NextResponse.json(
      { error: "Unable to reset your note." },
      { status: 500 }
    );
  }
}
