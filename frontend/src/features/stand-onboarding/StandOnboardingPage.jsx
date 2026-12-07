import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ShieldCheck, Sparkles, Store } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";

function getPassStorageKey(standCode) {
  return `onefidel_pass_${standCode}`;
}

export function StandOnboardingPage() {
  const { standCode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const refFromUrl = searchParams.get("ref") || "";

  const [loading, setLoading] = useState(true);
  const [standData, setStandData] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Registration form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  // OTP Recovery (C1) state
  const [otpMode, setOtpMode] = useState(false);
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem(getPassStorageKey(standCode));

    api
      .get(`/stands/${standCode}`, {
        headers: savedToken ? { "X-Pass-Token": savedToken } : {},
      })
      .then((res) => {
        if (res.data.resolved && res.data.returning_customer && res.data.pass_token) {
          navigate(`/portal/${res.data.pass_token}`, { replace: true });
          return;
        }
        setStandData(res.data);
      })
      .catch(() => {
        setStandData({ resolved: false, stand_code: standCode });
      })
      .finally(() => setLoading(false));
  }, [standCode, navigate]);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        full_name: fullName,
        phone: phone || null,
        email: email || null,
        date_of_birth: dateOfBirth || null,
        referral_code: refFromUrl || null,
      };

      const res = await api.post(`/stands/${standCode}/register`, payload);
      const token = res.data.pass.pass_token;
      localStorage.setItem(getPassStorageKey(standCode), token);
      navigate(`/portal/${token}`, { replace: true });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.require_otp_recovery) {
        setOtpMode(true);
        setOtpIdentifier(phone || email);
        setError(err.response.data.message);
      } else {
        const firstValidationError = err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat()[0]
          : null;
        setError(firstValidationError || err.response?.data?.message || "Erreur lors de l'inscription.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestOtp(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    setDemoOtpHint("");

    try {
      const res = await api.post("/customer/otp/request", {
        identifier: otpIdentifier,
        stand_code: standCode,
      });
      setOtpSent(true);
      if (res.data.is_demo && res.data.demo_code) {
        setDemoOtpHint(res.data.demo_code);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Impossible d'envoyer le code OTP.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await api.post("/customer/otp/verify", {
        identifier: otpIdentifier,
        stand_code: standCode,
        code: otpCode,
      });
      localStorage.setItem(getPassStorageKey(standCode), res.data.pass_token);
      navigate(`/portal/${res.data.pass_token}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Code OTP invalide.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
        <p className="text-sm font-semibold text-[#171717]/70">Chargement de l'espace fidélité...</p>
      </main>
    );
  }

  // Neutral Fallback
  if (!standData?.resolved) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <img
            src="/images/onefidel-logo-full.jpg"
            alt="OneFidel"
            className="mx-auto h-9 w-auto object-contain"
          />
          <Badge variant="neutral" className="mt-5">
            Stand {standCode}
          </Badge>
          <h1 className="mt-3 text-lg font-bold text-[#171717]">
            Stand non activé pour le moment
          </h1>
          <p className="mt-2 text-sm text-[#171717]/65">
            Ce support QR n'est pas encore associé à un commerçant actif. Veuillez contacter l'équipe OneFidel.
          </p>
        </Card>
      </main>
    );
  }

  const { merchant, loyalty_program: program } = standData;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4 py-8">
      <div className="w-full max-w-md">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <img
              src="/images/onefidel-logo-full.jpg"
              alt="OneFidel"
              className="h-7 w-auto object-contain"
            />
            <Badge variant="purple">{merchant.category}</Badge>
          </div>

          <div className="mt-6 rounded-2xl bg-[#F7F7FA] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5] text-[#FFFFFF]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#171717]">{merchant.name}</h1>
                {merchant.city && (
                  <p className="text-xs text-[#171717]/60">{merchant.city}</p>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-semibold text-[#171717]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#19C37D]" />
              {program.mode === "TAMPONS" ? (
                <span>
                  {program.tampons_target} tampons ={" "}
                  <strong className="text-[#5B3DF5]">
                    {program.tampon_reward_label || "Récompense gratuite"}
                  </strong>
                </span>
              ) : (
                <span>
                  {program.points_dh_unit} DH ={" "}
                  <strong className="text-[#5B3DF5]">
                    {program.points_per_unit} point(s)
                  </strong>
                </span>
              )}
            </div>

            {refFromUrl && (
              <div className="mt-2.5 rounded-xl bg-[#19C37D]/15 px-3.5 py-2 text-xs font-semibold text-[#19C37D]">
                Invitation parrainage détectée ({refFromUrl}) — bonus débloqué dès votre 1er achat !
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-xs font-semibold text-[#171717]">
              {error}
            </div>
          )}

          {!otpMode ? (
            <form onSubmit={handleRegister} className="mt-5 flex flex-col gap-3.5">
              <Input
                id="full_name"
                label="Nom complet *"
                placeholder="Yassine El Amrani"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                id="phone"
                type="tel"
                label="Téléphone (ou Email)"
                placeholder="0661112233"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Input
                id="email"
                type="email"
                label="Email (optionnel si téléphone)"
                placeholder="yassine@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                id="dob"
                type="date"
                label="Date de naissance"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />

              <Button type="submit" variant="primary" loading={submitting} className="mt-2 w-full">
                Créer ma carte de fidélité
              </Button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setOtpMode(true);
                }}
                className="mt-1 text-center text-xs font-semibold text-[#5B3DF5] hover:underline cursor-pointer"
              >
                Déjà inscrit(e) ? Récupérer ma carte via OTP
              </button>
            </form>
          ) : (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#171717]">
                <ShieldCheck className="h-4 w-4 text-[#19C37D]" />
                <span>Récupération de carte (OTP)</span>
              </div>

              {!otpSent ? (
                <form onSubmit={handleRequestOtp} className="flex flex-col gap-3.5">
                  <Input
                    id="otp_identifier"
                    label="Téléphone ou Email"
                    placeholder="0661112233"
                    value={otpIdentifier}
                    onChange={(e) => setOtpIdentifier(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="primary" loading={submitting} className="w-full">
                    Recevoir le code OTP
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3.5">
                  {demoOtpHint && (
                    <div className="rounded-xl bg-[#19C37D]/15 px-3.5 py-2.5 text-xs font-semibold text-[#171717]">
                      Mode Démo OTP — Votre code :{" "}
                      <span className="font-bold text-[#5B3DF5]">{demoOtpHint}</span>
                    </div>
                  )}
                  <Input
                    id="otp_code"
                    label="Code à 6 chiffres"
                    placeholder="123456"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="accent" loading={submitting} className="w-full">
                    Valider et ouvrir ma carte
                  </Button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setOtpMode(false);
                  setOtpSent(false);
                  setError("");
                }}
                className="mt-3 block w-full text-center text-xs font-semibold text-[#171717]/60 hover:underline cursor-pointer"
              >
                Retour à l'inscription
              </button>
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
