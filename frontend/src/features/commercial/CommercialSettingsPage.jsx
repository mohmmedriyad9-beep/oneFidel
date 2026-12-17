import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Mail, Phone, Save, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

export function CommercialSettingsPage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState({ name: "", email: "", phone: "", email_verified_at: null });
  const [form, setForm] = useState({ name: "" });
  const [emailDraft, setEmailDraft] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [demoEmailCode, setDemoEmailCode] = useState("");
  const [emailStep, setEmailStep] = useState(1);
  const [newPhone, setNewPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [phoneStep, setPhoneStep] = useState(1);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadProfile() {
    setLoading(true);
    try {
      const response = await api.get("/commercial/settings/profile");
      setProfile(response.data.data);
      setForm({ name: response.data.data.name || "" });
      setEmailDraft(response.data.data.email || "");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger vos paramètres.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadProfile(); }, []);

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.put("/commercial/settings/profile", { name: form.name });
      setProfile(response.data.data);
      setForm({ name: response.data.data.name || "" });
      await refreshUser();
      setNotice(response.data.message);
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Impossible d’enregistrer les paramètres.");
    } finally {
      setSaving(false);
    }
  }

  async function sendEmailCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    setEmailCode("");
    setDemoEmailCode("");
    try {
      const response = await api.post("/commercial/settings/email/request-otp", { email: emailDraft.trim() });
      setDemoEmailCode(response.data.demo_code || "");
      setEmailStep(2);
      setNotice(response.data.message);
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Impossible d’envoyer le code par e-mail.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmEmailCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.post("/commercial/settings/email/confirm-otp", {
        email: emailDraft.trim(),
        code: emailCode,
      });
      setProfile(response.data.data);
      setEmailDraft(response.data.data.email || "");
      setEmailCode("");
      setDemoEmailCode("");
      setEmailStep(1);
      await refreshUser();
      setNotice(response.data.message);
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Code invalide ou expiré.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPasswordSaving(true);
    try {
      const response = await api.put("/commercial/settings/password", {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: passwordConfirmation,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordConfirmation("");
      setNotice(response.data.message);
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Impossible de modifier le mot de passe.");
    } finally {
      setPasswordSaving(false);
    }
  }

  async function sendPhoneCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.post("/commercial/settings/phone/request-otp", { phone: newPhone });
      setDemoCode(response.data.is_demo ? response.data.demo_code || "" : "");
      setPhoneStep(2);
      setNotice("Code de vérification envoyé au nouveau numéro.");
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Impossible d’envoyer le code OTP.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmPhoneCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.post("/commercial/settings/phone/confirm-otp", { phone: newPhone, code: otpCode });
      setProfile(response.data.data);
      await refreshUser();
      setNewPhone("");
      setOtpCode("");
      setDemoCode("");
      setPhoneStep(1);
      setNotice(response.data.message);
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Code OTP invalide.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-3 sm:p-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card className="flex items-center gap-3 p-3 sm:p-5">
          <Link to="/commercial" aria-label="Retour à l’espace commercial" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#171717]/10 text-[#171717] hover:bg-[#F7F7FA]"><ArrowLeft className="h-4 w-4"/></Link>
          <div><h1 className="text-base font-bold text-[#171717] sm:text-lg">Paramètres du compte</h1><p className="text-xs text-[#171717]/55">Gérez votre nom, téléphone et adresse e-mail.</p></div>
        </Card>
        {notice && <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#166534]">{notice}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
        {loading ? <Card className="p-6 text-sm text-[#171717]/55">Chargement...</Card> : <>
          <Card className="p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#5B3DF5]"/><h2 className="text-sm font-bold text-[#171717]">Informations personnelles</h2></div>
            <form onSubmit={saveProfile} className="flex flex-col gap-3">
              <Input label="Nom complet *" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required maxLength={150}/>
              <Button type="submit" variant="primary" loading={saving} className="sm:w-fit"><Save className="h-4 w-4"/>Enregistrer</Button>
            </form>
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="mb-2 flex items-center gap-2"><Mail className="h-4 w-4 text-[#5B3DF5]"/><h2 className="text-sm font-bold text-[#171717]">E-mail de connexion</h2></div>
            <p className="mb-4 text-xs leading-relaxed text-[#171717]/60">Un code de 6 chiffres sera envoyé à la nouvelle adresse. L’adresse actuelle reste active jusqu’à sa vérification.</p>
            {emailStep === 1 ? <form onSubmit={sendEmailCode} className="flex flex-col gap-3">
              <Input type="email" label="Adresse e-mail" placeholder="nom@gmail.com" value={emailDraft} onChange={(event) => setEmailDraft(event.target.value)} required/>
              {profile.email && <p className={`text-xs font-semibold ${profile.email_verified_at ? "text-[#15803D]" : "text-amber-700"}`}>{profile.email_verified_at ? `Adresse actuelle vérifiée · ${profile.email}` : `Adresse actuelle non vérifiée · ${profile.email}`}</p>}
              {!profile.email && <p className="text-xs text-[#171717]/50">Aucune adresse e-mail n’est encore associée au compte.</p>}
              <Button type="submit" variant="outline" loading={saving} disabled={Boolean(profile.email_verified_at && emailDraft.trim().toLowerCase() === profile.email?.toLowerCase())} className="sm:w-fit">{profile.email_verified_at && emailDraft.trim().toLowerCase() === profile.email?.toLowerCase() ? "E-mail déjà vérifié" : "Envoyer le code"}</Button>
            </form> : <form onSubmit={confirmEmailCode} className="flex flex-col gap-3">
              <p className="text-xs text-[#171717]/60">Entrez le code reçu à {emailDraft.trim()}.</p>
              {demoEmailCode && <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900">Code de démonstration : <strong className="tracking-wider">{demoEmailCode}</strong>. Configurez Gmail SMTP pour recevoir le code par e-mail.</div>}
              <Input label="Code de vérification *" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required/>
              <div className="flex flex-wrap gap-2"><Button type="submit" variant="primary" loading={saving} disabled={emailCode.length !== 6}><CheckCircle2 className="h-4 w-4"/>Vérifier l’adresse</Button><Button type="button" variant="outline" onClick={() => { setEmailStep(1); setEmailCode(""); setDemoEmailCode(""); }}>Annuler</Button></div>
            </form>}
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-2"><Phone className="h-4 w-4 text-[#5B3DF5]"/><h2 className="text-sm font-bold text-[#171717]">Numéro de connexion</h2></div>
            <p className="mb-4 rounded-xl bg-[#F7F7FA] px-3 py-2.5 text-sm font-semibold text-[#171717]">Numéro actuel · {profile.phone || "Non défini"}</p>
            {phoneStep === 1 ? <form onSubmit={sendPhoneCode} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1"><Input type="tel" label="Nouveau numéro *" placeholder="0612345678" value={newPhone} onChange={(event) => setNewPhone(event.target.value)} required maxLength={30}/></div>
              <Button type="submit" variant="outline" loading={saving} className="sm:mb-0.5"><Phone className="h-4 w-4"/>Envoyer un OTP</Button>
            </form> : <form onSubmit={confirmPhoneCode} className="flex flex-col gap-3">
              <p className="text-xs text-[#171717]/60">Entrez le code reçu au {newPhone} pour confirmer ce numéro.</p>
              {demoCode && <div className="rounded-xl bg-[#19C37D]/15 px-3 py-2.5 text-xs font-semibold text-[#171717]">Mode Démo · Code OTP : <strong className="text-[#5B3DF5]">{demoCode}</strong></div>}
              <Input label="Code OTP à 6 chiffres *" value={otpCode} onChange={(event) => setOtpCode(event.target.value)} maxLength={6} required/>
              <div className="flex gap-2"><Button type="submit" variant="primary" loading={saving}><CheckCircle2 className="h-4 w-4"/>Confirmer</Button><Button type="button" variant="outline" onClick={() => { setPhoneStep(1); setOtpCode(""); setDemoCode(""); }}>Annuler</Button></div>
            </form>}
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="mb-2 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#5B3DF5]"/><h2 className="text-sm font-bold text-[#171717]">Changer le mot de passe</h2></div>
            <p className="mb-4 text-xs text-[#171717]/60">Confirmez votre mot de passe actuel avant d’en choisir un nouveau, avec au moins 8 caractères.</p>
            <form onSubmit={changePassword} className="flex flex-col gap-3">
              <Input type="password" autoComplete="current-password" label="Mot de passe actuel" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required/>
              <Input type="password" autoComplete="new-password" label="Nouveau mot de passe" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required/>
              <Input type="password" autoComplete="new-password" label="Confirmer le nouveau mot de passe" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required/>
              <Button type="submit" variant="primary" loading={passwordSaving} className="sm:w-fit">Mettre à jour le mot de passe</Button>
            </form>
          </Card>
          <Card className="flex items-start gap-3 bg-[#F7F7FA] p-4 sm:p-5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#5B3DF5]"/><p className="text-xs leading-relaxed text-[#171717]/65">Vous pouvez vous connecter avec votre numéro et votre mot de passe. Après vérification de votre adresse e-mail, vous pourrez également l’utiliser pour vous connecter.</p></Card>
        </>}
      </div>
    </main>
  );
}

