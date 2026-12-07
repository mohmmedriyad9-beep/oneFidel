import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";
  const emailFromUrl = searchParams.get("email") || "";

  const [email, setEmail] = useState(emailFromUrl);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [demoResetUrl, setDemoResetUrl] = useState("");
  const [error, setError] = useState("");

  async function handleForgot(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setDemoResetUrl("");
    setSubmitting(true);

    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
      if (res.data.demo_reset_url) {
        setDemoResetUrl(res.data.demo_reset_url);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const res = await api.post("/auth/reset-password", {
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      });
      setMessage(res.data.message);
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Lien invalide ou expiré.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
      <div className="w-full max-w-md">
        <Card className="p-8">
          <div className="mb-6 text-center">
            <img
              src="/images/onefidel-logo-full.jpg"
              alt="OneFidel"
              className="mx-auto h-9 w-auto object-contain"
            />
            <h1 className="mt-4 text-xl font-bold text-[#171717]">
              {token ? "Nouveau mot de passe" : "Mot de passe oublié"}
            </h1>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-xs font-semibold text-[#171717]">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 rounded-xl bg-[#19C37D]/15 px-4 py-3 text-xs font-semibold text-[#19C37D]">
              {message}
              {demoResetUrl && (
                <a
                  href={demoResetUrl}
                  className="mt-2 block break-all text-[#5B3DF5] underline"
                >
                  Ouvrir le lien de réinitialisation (Démo)
                </a>
              )}
            </div>
          )}

          {!token ? (
            <form onSubmit={handleForgot} className="flex flex-col gap-4">
              <Input
                type="email"
                label="Votre adresse email"
                placeholder="karim@cafeatlas.ma"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" loading={submitting} className="w-full">
                Envoyer le lien de réinitialisation
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="flex flex-col gap-4">
              <Input type="email" label="Email" value={email} disabled />
              <Input
                type="password"
                label="Nouveau mot de passe (min 8)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                type="password"
                label="Confirmer le mot de passe"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" loading={submitting} className="w-full">
                Réinitialiser le mot de passe
              </Button>
            </form>
          )}

          <Link
            to="/login"
            className="mt-4 block text-center text-xs font-semibold text-[#5B3DF5] hover:underline"
          >
            Retour à la connexion
          </Link>
        </Card>
      </div>
    </main>
  );
}
