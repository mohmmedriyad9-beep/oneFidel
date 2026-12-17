import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { getDefaultRouteForRole, useAuth } from "./AuthContext";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const loggedUser = await login(email, password);
      navigate(getDefaultRouteForRole(loggedUser.role), { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Impossible de se connecter. Vérifiez vos identifiants."
      );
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
              className="mx-auto h-10 w-auto object-contain"
            />
            <h1 className="mt-4 text-xl font-bold text-[#171717]">
              Connexion Espace Pro
            </h1>
            <p className="mt-1 text-sm text-[#171717]/60">
              Admin, Commercial, Commerçant ou Caissier
            </p>
          </div>

          {searchParams.get("email_verified") === "1" && (
            <div className="mb-4 rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#171717]">
              Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter.
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-sm font-semibold text-[#171717]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="email"
              type="text"
              label="Email ou Téléphone"
              placeholder="0612345678 ou email@exemple.ma"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              type="password"
              label="Mot de passe"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              className="mt-2 w-full"
            >
              Se connecter
            </Button>
            <Link
              to="/forgot-password"
              className="text-center text-xs font-semibold text-[#5B3DF5] hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </form>
        </Card>
      </div>
    </main>
  );
}
