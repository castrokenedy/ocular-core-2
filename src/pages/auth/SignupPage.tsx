import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AuthShell from "@/pages/auth/components/AuthShell";
import { supabase } from "@/lib/supabase";
import { ensureProfile, translateAuthError } from "@/lib/auth";

type Role = "medico" | "clinica";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("medico");
  const [crm, setCrm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const meta = {
      full_name: fullName,
      role,
      crm: role === "medico" ? crm : null,
      clinic: role === "clinica" ? fullName : null,
    };

    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { data: meta },
    });

    if (err) {
      setError(translateAuthError(err.message));
      setLoading(false);
      return;
    }

    if (data.session && data.user) {
      await ensureProfile(data.user);
      setLoading(false);
      navigate("/dashboard", { replace: true });
      return;
    }

    setLoading(false);
    setInfo(t("auth.signup.checkEmail"));
  };

  return (
    <AuthShell
      title={t("auth.signup.title")}
      subtitle={t("auth.signup.subtitle")}
      footer={
        <p className="text-center text-sm text-foreground-500">
          {t("auth.signup.haveAccount")}{" "}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            {t("auth.login.submit")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Role selector */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground-800">
            {t("auth.signup.accountType")}
          </label>
          <div className="flex gap-2 rounded-full border border-background-200 bg-background-50 p-1">
            {([
              { value: "medico" as const, labelKey: "auth.signup.role.physician" },
              { value: "clinica" as const, labelKey: "auth.signup.role.clinic" },
            ]).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRole(opt.value)}
                className={`whitespace-nowrap flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  role === opt.value
                    ? "bg-primary-500 text-background-50"
                    : "text-foreground-600 hover:bg-background-100"
                }`}
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-foreground-800">
            {role === "medico" ? t("auth.signup.fullName") : t("auth.signup.clinicName")}
          </label>
          <input
            id="fullName"
            name="full_name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            placeholder={role === "medico" ? t("auth.signup.namePlaceholder") : t("auth.signup.clinicPlaceholder")}
          />
        </div>

        {role === "medico" && (
          <div>
            <label htmlFor="crm" className="mb-1.5 block text-sm font-medium text-foreground-800">
              {t("auth.signup.crm")}
            </label>
            <input
              id="crm"
              name="crm"
              type="text"
              value={crm}
              onChange={(e) => setCrm(e.target.value)}
              className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              placeholder={t("auth.signup.crmPlaceholder")}
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground-800">
            {t("auth.login.email")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            placeholder={t("auth.login.emailPlaceholder")}
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground-800">
            {t("auth.login.password")}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            placeholder={t("auth.signup.passwordHint")}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <i className="ri-error-warning-line mt-0.5" />
            {error}
          </div>
        )}

        {info && (
          <div className="flex items-start gap-2 rounded-md bg-primary-50 px-3 py-2.5 text-sm text-primary-700">
            <i className="ri-mail-check-line mt-0.5" />
            {info}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="whitespace-nowrap flex w-full items-center justify-center gap-2 rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-background-50/40 border-t-background-50" />
          )}
          {loading ? t("auth.signup.submitting") : t("auth.signup.submit")}
        </button>
      </form>
    </AuthShell>
  );
}