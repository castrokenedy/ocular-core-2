import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/config/demo";
import { useDemoSession } from "@/config/demoSession";
import type { Session, User } from "@supabase/supabase-js";

export interface Profile {
  id: string;
  full_name: string | null;
  role: string;
  crm: string | null;
  clinic: string | null;
}

const DEMO_USER_ID = "00000000-0000-0000-0000-000000000099";

export function useAuth() {
  const demo = useDemoSession();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!DEMO_MODE);

  useEffect(() => {
    if (DEMO_MODE) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
      } catch {
        if (mounted) {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    checkSession();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (DEMO_MODE) return;
    if (!user) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfile(data as Profile | null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (DEMO_MODE) {
    const isReception = demo.role === "recepcao";
    const demoUser = {
      id: DEMO_USER_ID,
      email: isReception ? "recepcao.demo@ocular-workspace.local" : "medico.demo@ocular-workspace.local",
    } as User;
    const demoSession = {
      access_token: "synthetic-demo-token",
      token_type: "bearer",
      user: demoUser,
    } as Session;
    const demoProfile: Profile = {
      id: DEMO_USER_ID,
      full_name: isReception ? demo.receptionistName : demo.physicianName,
      role: isReception ? "recepcao" : "medico",
      crm: isReception ? null : demo.physicianCrm,
      clinic: demo.clinicName,
    };

    return {
      session: demoSession,
      user: demoUser,
      profile: demoProfile,
      loading: false,
      signOut: async () => {},
    };
  }

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { session, user, profile, loading, signOut };
}
