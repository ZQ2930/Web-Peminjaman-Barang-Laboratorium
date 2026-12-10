import { createClient } from "@supabase/supabase-js";
import DOMPurify from "dompurify";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (supabaseAnonKey?.startsWith("sb_secret_")) {
    throw new Error(
        "VITE_SUPABASE_ANON_KEY must be a public anon or publishable key, not a secret key."
    );
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function sanitizeInput(value) {
    if (typeof value !== "string") return value;
    return DOMPurify.sanitize(value, {
        ALLOWED_TAGS: [],
        ALLOWED_ATTR: []
    }).trim();
}