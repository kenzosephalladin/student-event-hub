
import { createClient } from
'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://wjlxdmmkmpjctdtilznt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_C8bg0bmvhJqeoYhT1c7Ltg_Z8YyoYus';

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
