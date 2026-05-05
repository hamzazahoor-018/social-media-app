import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

function useSupabase() {
    const [supabase] = useState(() => createClient());
    return supabase;
}

export default useSupabase;

//replace in home page