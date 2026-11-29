const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = (window as any).supabase?.createClient(
  supabaseUrl,
  supabaseAnonKey
);