import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createMockSupabaseClient } from './lib/mock/mockSupabase';

const useMock = import.meta.env.VITE_USE_MOCK === 'true';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isValidUrl = (url: string) => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

export const supabase: SupabaseClient = useMock
    ? createMockSupabaseClient()
    : (isValidUrl(supabaseUrl) && supabaseAnonKey && supabaseAnonKey !== 'YOUR_SUPABASE_ANON_KEY')
        ? createClient(supabaseUrl, supabaseAnonKey)
        : null as unknown as SupabaseClient;

if (!useMock && !supabase) {
    console.warn('Supabase client not initialized: Missing or invalid credentials.');
}

if (useMock) {
    console.info('[Mock] Supabase mock ativo. Login: admin@qa.dev / Admin@123');
}
