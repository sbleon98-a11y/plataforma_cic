const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://raropdruophvndptgwyf.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_oAsZO2jKNigob-owDL18vQ_4qrDHuC4';

const sdk = (window as any).supabase;

export const supabase =
  sdk && typeof sdk.createClient === 'function' && supabaseUrl && supabaseAnonKey
    ? sdk.createClient(supabaseUrl, supabaseAnonKey)
    : null;