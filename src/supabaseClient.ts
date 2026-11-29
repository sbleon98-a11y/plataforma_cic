const rawUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '');
const rawKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim().replace(/^["']|["']$/g, '');

const supabaseUrl = rawUrl.startsWith('https://')
  ? rawUrl
  : 'https://raropdruophvndptgwyf.supabase.co';

const supabaseAnonKey = rawKey.startsWith('sb_') || rawKey.startsWith('eyJ')
  ? rawKey
  : 'sb_publishable_oAsZO2jKNigob-owDL18vQ_4qrDHuC4';

const sdk = (window as any).supabase;

export const supabase =
  sdk && typeof sdk.createClient === 'function'
    ? sdk.createClient(supabaseUrl, supabaseAnonKey)
    : null;