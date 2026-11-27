"use client";
import { useEffect, useState } from "react";
import type { Subscription } from "@supabase/supabase-js";

// Admin = any signed-in Supabase user (same rule as app/admin/layout.tsx).
export default function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let subscription: Subscription | undefined;
    let cancelled = false;

    (async () => {
      const { supabase } = await import("@/lib/supabaseClient");
      const { data: { session } } = await supabase.auth.getSession();
      if (!cancelled) setIsAdmin(!!session);
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setIsAdmin(!!session);
      });
      subscription = data.subscription;
      if (cancelled) subscription.unsubscribe();
    })();

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, []);

  return isAdmin;
}
