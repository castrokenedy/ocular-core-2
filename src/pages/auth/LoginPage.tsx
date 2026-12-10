import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AuthShell from "@/pages/auth/components/AuthShell";
import { supabase } from "@/lib/supabase";
import { ensureProfile, translateAuthError } from "@/lib/auth";
import { DEMO_MODE } from "@/config/demo";
import { setDemoRole } from "@/config/demoSession";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (err) {
        setError(translateAuthError(err.message));
        return;
      }

      if (!data.session) {
        setError(t("auth.login.sessionError"));
        return;
      }

      // Ensure the profile exists before navigating
      if (data.user) {
        await ensureProfile(data.user);
      }

      // Give onAuthStateChange a moment to propagate the session
      await new Promise((r) => setTimeout(r, 300));

      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(from && from !== "/login" ? from : "/dashboard", { replace: true });
    } catch {
      setError(t("auth.login.unexpectedError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <p className="text-center text-sm text-foreground-500">
          {t("auth.login.noAccount")}{" "}
          <Link to="/signup" className="font-semibold text-primary-600 hover:text-primary-700">
            {t("auth.login.createAccount")}
          </Link>
        </p>
      }
    >
      {DEMO_MODE && (
        <div className="mb-5 rounded-lg border border-primary-200 bg-primary-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-700">
            Ambiente de Homologação (Dados Sintéticos)
          </p>
          <p className="mt-1 text-xs text-foreground-600">
            Acesse diretamente com perfil simulado sem autenticação externa:
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDemoRole("medico");
                navigate("/medico");
              }}
              className="flex items-center justify-center gap-1.5 rounded-md bg-primary-500 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-600"
            >
              <i className="ri-stethoscope-line" /> Portal Médico
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoRole("recepcao");
                navigate("/recepcao");
              }}
              className="flex items-center justify-center gap-1.5 rounded-md border border-primary-300 bg-background-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100"
            >
              <i className="ri-calendar-schedule-line" /> Recepção
            </button>
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <i className="ri-error-warning-line mt-0.5" />
            {error}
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
          {loading ? t("auth.login.submitting") : t("auth.login.submit")}
        </button>
      </form>
    </AuthShell>
  );
}