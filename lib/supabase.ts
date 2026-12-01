import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ListItem {
  id: string;
  name: string;
  category: string;
  bought: boolean;
}

export interface ShoppingListRecord {
  id: string;
  name: string;
  items: ListItem[];
  created_at: string;
}
