import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface WriterRow {
  id: string;
  name: string;
  email: string;
  note: string;
  frequency: "monthly" | "random";
  avatar: Record<string, unknown>;
  confirmed: boolean;
  created_at: string;
}

export interface LetterRow {
  id: string;
  writer_id: string;
  send_date: string;
  subject: string | null;
  body: string | null;
  sent_at: string | null;
  created_at: string;
}

export function getSupabaseServerClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("Supabase server client must not be used in the browser.");
  }

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variables."
    );
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
