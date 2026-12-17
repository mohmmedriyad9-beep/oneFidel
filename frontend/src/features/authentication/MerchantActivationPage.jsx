import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Phone, ShieldCheck, Store } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { getDefaultRouteForRole, useAuth } from "./AuthContext";

export function MerchantActivationPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState(null);
  const [step, setStep] = useState(1);

  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/auth/activate/${token}`)
      .then((res) => {
        setInfo(res.data);
        setPhone(res.data.merchant?.phone || "");
      })
      .catch((err) => setError(err.response?.data?.message || "Lien d'activation invalide ou déjà utilisé."))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSendOtp(e) {
    e.preventDefault();
    setError("");
    setDemoCode("");
    setSubmitting(true);

    try {
      const res = await api.post(`/auth/activate/${token}/send-otp`, { phone });
      if (res.data.is_demo && res.data.demo_code) {
        setDemoCode(res.data.demo_code);
      }
      setStep(2);
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Impossible d'envoyer le code OTP.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await api.post(`/auth/activate/${token}/verify-otp`, { phone, code });
      setStep(3);
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Code OTP invalide.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await api.post(`/auth/activate/${token}/complete`, {
        phone,
        password,
        password_confirmation: passwordConfirmation,
      });
      loginWithToken(res.data.token, res.data.user);
      navigate(getDefaultRouteForRole(res.data.user.role), { replace: true });
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Impossible d'activer le compte.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
        <p className="text-sm font-semibold text-[#171717]/70">Chargement...</p>
      </main>
    );
  }

  if (!info) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <img
            src="/images/onefidel-logo-full.jpg"
            alt="OneFidel"
            className="mx-auto h-9 w-auto object-contain"
          />
          <p className="mt-4 text-sm font-semibold text-[#171717]">{error}</p>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
      <div className="w-full max-w-md">
        <Card className="p-8">
          <div className="text-center">
            <img
              src="/images/onefidel-logo-full.jpg"
              alt="OneFidel"
              className="mx-auto h-9 w-auto object-contain"
            />
            <div className="mt-5 flex items-center justify-center gap-3">
              {info.merchant?.logo_url ? (
                <img
                  src={info.merchant.logo_url}
                  alt={info.merchant.name}
                  className="h-11 w-11 rounded-xl border border-[#171717]/10 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5B3DF5] text-[#FFFFFF]">
                  <Store className="h-5 w-5" />
                </div>
              )}
              <div className="text-left">
                <h1 className="text-lg font-bold text-[#171717]">{info.merchant?.name || "Espace Commercial"}</h1>
                <p className="text-xs text-[#171717]/60">Bienvenue, {info.owner_name}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-xs font-semibold text-[#171717]">
              {error}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="mt-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                <Phone className="h-4 w-4 text-[#5B3DF5]" />
                <span>Étape 1 : Numéro de téléphone (WhatsApp / SMS)</span>
              </div>
              <p className="text-xs text-[#171717]/65">
                Saisissez votre numéro pour recevoir le code de vérification OTP. Ce numéro vous
                servira ensuite pour vous connecter.
              </p>
              <Input
                type="tel"
                label="Téléphone *"
                placeholder="0612345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" loading={submitting} className="mt-1 w-full">
                Recevoir le code OTP
              </Button>
            </form>
          ) : step === 2 ? (
            <form onSubmit={handleVerifyOtp} className="mt-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                <ShieldCheck className="h-4 w-4 text-[#19C37D]" />
                <span>Étape 2 : Vérification du code OTP</span>
              </div>

              {demoCode && (
                <div className="rounded-xl bg-[#19C37D]/15 px-3.5 py-2.5 text-xs font-semibold text-[#171717]">
                  Mode Démo OTP ({phone}) — Code :{" "}
                  <strong className="text-[#5B3DF5]">{demoCode}</strong>
                </div>
              )}

              <Input
                label="Code OTP à 6 chiffres *"
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" loading={submitting} className="mt-1 w-full">
                Vérifier le code
              </Button>
            </form>
          ) : (
            <form onSubmit={handleComplete} className="mt-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                <CheckCircle2 className="h-4 w-4 text-[#19C37D]" />
                <span>Étape 3 : Choisir un mot de passe</span>
              </div>
              <Input
                type="password"
                label="Nouveau mot de passe (min 8) *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                type="password"
                label="Confirmer le mot de passe *"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required
              />
              <Button type="submit" variant="accent" loading={submitting} className="mt-1 w-full">
                Accéder à mon espace
              </Button>
            </form>
          )}
        </Card>
      </div>
    </main>
  );
}
