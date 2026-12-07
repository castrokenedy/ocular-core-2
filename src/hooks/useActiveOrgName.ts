import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getCurrentOrgId } from "@/lib/org";

/** Read-only active organization name for display (never a tenant authority). */
export function useActiveOrgName(): string {
  const [name, setName] = useState("OCULAR");
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const orgId = await getCurrentOrgId();
        if (!orgId) return;
        const { data } = await supabase.from("organizations").select("name").eq("id", orgId).maybeSingle();
        if (mounted && data && (data as { name?: string }).name) {
          setName((data as { name: string }).name);
        }
      } catch {
        // non-critical display value
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);
  return name;
}