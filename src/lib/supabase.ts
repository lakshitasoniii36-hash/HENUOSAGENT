import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ContactSubmission {
  name: string;
  email: string;
  phone: string;
  query: string;
}

export async function saveContactSubmission(data: ContactSubmission) {
  const { error } = await supabase.from('contact_submissions').insert([
    {
      name: data.name,
      email: data.email,
      phone: data.phone,
      query: data.query,
      created_at: new Date().toISOString(),
    },
  ]);

  if (error) throw error;
}
