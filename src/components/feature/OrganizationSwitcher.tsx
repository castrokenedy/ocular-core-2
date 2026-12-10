import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { getCurrentOrgId } from "@/lib/org";
import { DEMO_MODE } from "@/config/demo";

interface OrgInfo {
  id: string;
  name: string;
}

/**
 * Read-only active-organization indicator.
 *
 * Deliberately display-only: it makes the multi-organization model visible without
 * altering the existing tenant resolution (`getCurrentOrgId` / `org_members`).
 */
export default function OrganizationSwitcher() {
  const { t } = useTranslation();
  const [orgs, setOrgs] = useState<OrgInfo[]>(
    DEMO_MODE ? [{ id: "demo-org", name: "Instituto Ocular · Matriz" }] : []
  );
  const [activeId, setActiveId] = useState<string | null>(DEMO_MODE ? "demo-org" : null);

  useEffect(() => {
    if (DEMO_MODE) return;
    let mounted = true;
    (async () => {
      try {
        const orgId = await getCurrentOrgId();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        let ids: string[] = [];
        if (user) {
          const { data } = await supabase
            .from("org_members")
            .select("organization_id")
            .eq("user_id", user.id);
          ids = ((data ?? []) as { organization_id: string }[]).map((m) => m.organization_id);
        }

        const names: Record<string, string> = {};
        if (ids.length > 0) {
          const { data: rows } = await supabase
            .from("organizations")
            .select("id, name")
            .in("id", ids);
          ((rows ?? []) as { id: string; name: string }[]).forEach((o) => {
            names[o.id] = o.name;
          });
        }

        if (!mounted) return;
        const list: OrgInfo[] = ids.map((id) => ({ id, name: names[id] || "OCULAR" }));
        setOrgs(list);
        setActiveId(orgId ?? list[0]?.id ?? null);
      } catch {
        // Fail silently — the indicator is non-critical UI.
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const active = orgs.find((o) => o.id === activeId) ?? orgs[0];
  const label = active?.name ?? "OCULAR";
  const multi = orgs.length > 1;

  return (
    <div
      className="hidden items-center gap-2 rounded-md border border-background-200 bg-background-50 px-3 py-1.5 md:flex"
      title={multi ? t("org.units", { count: orgs.length }) : t("org.active")}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-100 text-primary-700">
        <i className="ri-building-2-line text-sm" aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="max-w-[160px] truncate text-xs font-semibold text-foreground-800">{label}</p>
        <p className="text-[10px] text-foreground-400">
          {multi ? t("org.units", { count: orgs.length }) : t("org.active")}
        </p>
      </div>
    </div>
  );
}