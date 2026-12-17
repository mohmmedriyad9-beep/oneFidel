import { useEffect, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

const EMPTY_PROFILE = {
  name: "",
  category: "",
  city: "",
  owner_name: "",
  google_review_url: "",
};

function getErrorMessage(err, fallback) {
  const validationErrors = err.response?.data?.errors;
  if (validationErrors) {
    const firstError = Object.values(validationErrors).flat()[0];
    if (firstError) return firstError;
  }

  return err.response?.data?.message || fallback;
}

export function MerchantSettingsPage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [phone, setPhone] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [emailOtpRequested, setEmailOtpRequested] = useState(false);
  const [demoEmailCode, setDemoEmailCode] = useState("");
  const [currentPhone, setCurrentPhone] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/merchant/settings/profile");
      const { merchant, owner } = res.data.data;
      setOwnerEmail(owner.email || "");
      setSavedEmail(owner.email || "");
      setEmailVerified(Boolean(owner.email_verified_at));
      setProfile({
        name: merchant.name || "",
        category: merchant.category || "",
        city: merchant.city || "",
        owner_name: owner.name || "",
        google_review_url: merchant.google_review_url || "",
      });
      setPhone(owner.phone || "");
      setCurrentPhone(owner.phone || "");
      setLogoPreview(merchant.logo_url || "");
      setProfileLoaded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de charger les paramètres."));
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setProfileSaving(true);

    const formData = new FormData();
    formData.append("name", profile.name);
    formData.append("category", profile.category);
    formData.append("city", profile.city);
    formData.append("owner_name", profile.owner_name);
    formData.append("google_review_url", profile.google_review_url);
    if (logoFile) formData.append("logo", logoFile);

    try {
      const res = await api.post("/merchant/settings/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const { merchant, owner } = res.data.data;
      setOwnerEmail(owner.email || "");
      setSavedEmail(owner.email || "");
      setEmailVerified(Boolean(owner.email_verified_at));
      setProfile({
        name: merchant.name || "",
        category: merchant.category || "",
        city: merchant.city || "",
        owner_name: owner.name || "",
        google_review_url: merchant.google_review_url || "",
      });
      setLogoPreview(merchant.logo_url || "");
      setLogoFile(null);
      await refreshUser();
      setNotice("Les informations du commerçant ont été mises à jour.");
    } catch (err) {
      setError(getErrorMessage(err, "Erreur lors de la mise à jour du profil."));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleRequestEmailOtp(e) {
    e?.preventDefault();
    setNotice("");
    setError("");
    setEmailSaving(true);
    setEmailCode("");
    setDemoEmailCode("");

    try {
      const res = await api.post("/merchant/settings/email/request-otp", { email: ownerEmail.trim() });
      setEmailOtpRequested(true);
      setDemoEmailCode(res.data.demo_code || "");
      setNotice(res.data.message || "Un code de vérification a été envoyé à votre adresse e-mail.");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible d'envoyer le code par e-mail."));
    } finally {
      setEmailSaving(false);
    }
  }

  async function handleConfirmEmailOtp(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setEmailSaving(true);

    try {
      const res = await api.post("/merchant/settings/email/confirm-otp", {
        email: ownerEmail.trim(),
        code: emailCode,
      });
      const verifiedOwner = res.data.data.owner;
      setOwnerEmail(verifiedOwner.email || "");
      setSavedEmail(verifiedOwner.email || "");
      setEmailVerified(Boolean(verifiedOwner.email_verified_at));
      setEmailOtpRequested(false);
      setEmailCode("");
      setDemoEmailCode("");
      await refreshUser();
      setNotice(res.data.message || "Adresse e-mail vérifiée et ajoutée au compte.");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de vérifier le code e-mail."));
    } finally {
      setEmailSaving(false);
    }
  }

  async function handleRequestPhoneOtp(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setPhoneSaving(true);
    setOtpRequested(false);
    setDemoCode("");

    try {
      const res = await api.post("/merchant/settings/phone/request-otp", { phone });
      setOtpRequested(true);
      setDemoCode(res.data.demo_code || "");
      setNotice(res.data.message || "Code OTP envoyé au nouveau numéro.");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible d'envoyer le code OTP."));
    } finally {
      setPhoneSaving(false);
    }
  }

  async function handleConfirmPhoneOtp(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setPhoneSaving(true);

    try {
      const res = await api.post("/merchant/settings/phone/confirm-otp", {
        phone,
        code: phoneCode,
      });
      setCurrentPhone(phone);
      setOtpRequested(false);
      setPhoneCode("");
      setDemoCode("");
      await refreshUser();
      setNotice(res.data.message || "Numéro de téléphone mis à jour.");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de vérifier le code OTP."));
    } finally {
      setPhoneSaving(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setPasswordSaving(true);

    try {
      const res = await api.put("/merchant/settings/password", {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: passwordConfirmation,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordConfirmation("");
      setNotice(res.data.message || "Mot de passe mis à jour.");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de mettre à jour le mot de passe."));
    } finally {
      setPasswordSaving(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <p className="text-sm text-[#171717]/60">Chargement des paramètres...</p>
      </Card>
    );
  }

  if (!profileLoaded) {
    return (
      <Card>
        <p className="mb-3 text-sm font-semibold text-[#171717]">{error}</p>
        <Button variant="outline" onClick={loadProfile}>Réessayer</Button>
      </Card>
    );
  }

  const emailMatchesSaved = ownerEmail.trim().toLowerCase() === savedEmail.trim().toLowerCase();
  const savedEmailIsVerified = Boolean(savedEmail && emailVerified);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {notice && (
        <div className="lg:col-span-2 rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#171717]">
          {notice}
        </div>
      )}
      {error && (
        <div className="lg:col-span-2 rounded-xl border border-[#171717]/15 bg-white px-4 py-3 text-sm font-semibold text-[#171717]">
          {error}
        </div>
      )}

      <Card className="lg:col-span-2">
        <h2 className="mb-1 text-base font-bold text-[#171717]">Informations du commerçant</h2>
        <p className="mb-4 text-sm text-[#171717]/60">
          Les informations ajoutées par l'administrateur sont déjà remplies. Vous pouvez les modifier ici.
        </p>
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Nom du magasin *"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
            <Input
              label="Catégorie *"
              value={profile.category}
              onChange={(e) => setProfile({ ...profile, category: e.target.value })}
              required
            />
            <Input
              label="Ville"
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
            />
            <Input
              label="Nom complet du propriétaire *"
              value={profile.owner_name}
              onChange={(e) => setProfile({ ...profile, owner_name: e.target.value })}
              required
            />
          </div>

          <Input
            label="Lien Google Review"
            placeholder="https://g.page/..."
            value={profile.google_review_url}
            onChange={(e) => setProfile({ ...profile, google_review_url: e.target.value })}
          />

          <div className="flex flex-col gap-3 rounded-xl bg-[#F7F7FA] p-4 sm:flex-row sm:items-center">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo actuel du magasin"
                className="h-16 w-16 rounded-xl border border-[#171717]/10 bg-white object-contain p-1"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-xs text-[#171717]/45">
                Aucun logo
              </div>
            )}
            <div className="flex-1">
              <label htmlFor="merchant-logo" className="mb-1.5 block text-sm font-semibold text-[#171717]">
                Logo du magasin
              </label>
              <input
                id="merchant-logo"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setLogoFile(file);
                  if (file) setLogoPreview(URL.createObjectURL(file));
                }}
                className="block w-full text-sm text-[#171717]/70 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" loading={profileSaving} className="self-start">
            Enregistrer les informations
          </Button>
        </form>
      </Card>

      <Card className="lg:col-span-2">
        <h2 className="mb-1 text-base font-bold text-[#171717]">E-mail de connexion</h2>
        <p className="mb-4 text-sm text-[#171717]/60">
          Vérifiez votre adresse avec le code envoyé dans sa boîte e-mail. Après validation, vous pourrez vous connecter avec votre numéro ou votre e-mail et le même mot de passe.
        </p>
        <form onSubmit={handleRequestEmailOtp} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Input
              type="email"
              label="Adresse e-mail"
              placeholder="nom@exemple.ma"
              value={ownerEmail}
              onChange={(e) => {
                setOwnerEmail(e.target.value);
                setEmailOtpRequested(false);
                setEmailCode("");
                setDemoEmailCode("");
              }}
              required
            />
            <Button
              type="submit"
              variant="outline"
              loading={emailSaving && !emailOtpRequested}
              disabled={!ownerEmail.trim() || (emailMatchesSaved && savedEmailIsVerified)}
            >
              {savedEmailIsVerified && emailMatchesSaved ? "E-mail déjà vérifié" : "Envoyer le code"}
            </Button>
          </div>
          <p className={savedEmailIsVerified && emailMatchesSaved ? "text-xs font-medium text-[#15803D]" : "text-xs font-medium text-[#171717]/55"}>
            {savedEmailIsVerified && emailMatchesSaved
              ? "Votre adresse e-mail est vérifiée."
              : savedEmailIsVerified
                ? `L’adresse actuelle ${savedEmail} reste active jusqu’à la vérification de la nouvelle adresse.`
                : savedEmail
                  ? `L’adresse ${savedEmail} n’est pas encore vérifiée.`
                  : "Aucune adresse e-mail n’est encore associée à votre compte."}
          </p>
        </form>
        {emailOtpRequested && (
          <form onSubmit={handleConfirmEmailOtp} className="mt-4 flex flex-col gap-3 rounded-xl bg-[#F7F7FA] p-4">
            <p className="text-sm font-semibold text-[#171717]">Saisissez le code reçu à {ownerEmail.trim()}.</p>
            {demoEmailCode && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Code de démonstration : <strong className="tracking-wider">{demoEmailCode}</strong>. Pour recevoir le code dans Gmail, configurez SMTP Gmail dans backend/.env.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
              <Input
                label="Code de vérification *"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={emailCode}
                onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
              <Button type="submit" variant="primary" loading={emailSaving} disabled={emailCode.length !== 6}>
                Vérifier l’adresse
              </Button>
              <Button type="button" variant="outline" loading={emailSaving} onClick={handleRequestEmailOtp}>
                Renvoyer le code
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-bold text-[#171717]">Numéro de téléphone</h2>
        <p className="mb-4 text-sm text-[#171717]/60">
          Le nouveau numéro sera enregistré après sa vérification par OTP.
        </p>
        <Input
          type="tel"
          label="Numéro actuel"
          value={currentPhone || "Non renseigné"}
          readOnly
        />
        {!otpRequested ? (
          <form onSubmit={handleRequestPhoneOtp} className="mt-3 flex flex-col gap-3">
            <Input
              type="tel"
              label="Nouveau numéro"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setPhoneCode("");
                setDemoCode("");
              }}
              required
            />
            <Button
              type="submit"
              variant="outline"
              loading={phoneSaving}
              disabled={!phone || phone.trim() === currentPhone.trim()}
            >
              Envoyer le code OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleConfirmPhoneOtp} className="mt-3 flex flex-col gap-3">
            <Input
              type="tel"
              label="Nouveau numéro"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setOtpRequested(false);
                setPhoneCode("");
                setDemoCode("");
              }}
              required
            />
            {demoCode && (
              <p className="rounded-lg bg-[#F7F7FA] p-3 text-sm text-[#171717]">
                Code OTP de démonstration : <strong>{demoCode}</strong>
              </p>
            )}
            <Input
              label="Code OTP *"
              inputMode="numeric"
              maxLength={6}
              value={phoneCode}
              onChange={(e) => setPhoneCode(e.target.value)}
              required
            />
            <Button
              type="submit"
              variant="primary"
              loading={phoneSaving}
              disabled={phoneCode.length !== 6}
            >
              Vérifier et enregistrer
            </Button>
          </form>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-bold text-[#171717]">Changer le mot de passe</h2>
        <p className="mb-4 text-sm text-[#171717]/60">
          Le nouveau mot de passe doit contenir au moins 8 caractères.
        </p>
        <form onSubmit={handleChangePassword} className="flex flex-col gap-3">
          <Input
            type="password"
            autoComplete="current-password"
            label="Mot de passe actuel"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            type="password"
            autoComplete="new-password"
            label="Nouveau mot de passe"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            type="password"
            autoComplete="new-password"
            label="Confirmer le nouveau mot de passe"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" loading={passwordSaving}>
            Mettre à jour le mot de passe
          </Button>
        </form>
      </Card>
    </div>
  );
}
