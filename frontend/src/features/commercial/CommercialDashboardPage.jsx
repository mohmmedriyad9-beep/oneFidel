import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, LogOut, MapPin, Plus, RotateCw, Settings, Share2, Store } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { CityCombobox } from "../../components/ui/CityCombobox";
import { MerchantCategoryCombobox } from "../../components/ui/MerchantCategoryCombobox";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

const EMPTY_FORM = { name: "", category: "cafe", city: "", phone: "", owner_name: "", stand_id: "", mode: "TAMPONS", tampons_target: "8", points_dh_unit: "10", points_per_unit: "1" };
export function CommercialDashboardPage() {
  const { user, logout } = useAuth();
  const [stands, setStands] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [renewingMerchantId, setRenewingMerchantId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      const [standResponse, merchantResponse] = await Promise.all([
        api.get("/commercial/stands"),
        api.get("/commercial/merchants"),
      ]);
      setStands(standResponse.data.data || []);
      setMerchants(merchantResponse.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger votre espace commercial.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const response = await api.post("/commercial/merchants", {
        ...form,
        tampons_target: Number(form.tampons_target),
        points_dh_unit: Number(form.points_dh_unit),
        points_per_unit: Number(form.points_per_unit),
      });
      const merchant = response.data.data;
      setForm(EMPTY_FORM);
      setNotice(`${merchant.name} a été créé avec le stand ${merchant.stands?.[0]?.stand_code || ""}. Son compte attend l’activation du propriétaire.`);
      setIsCreateOpen(false);
      await loadData();
    } catch (err) {
      const firstError = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || "Impossible de créer le commerçant.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Lien d’activation copié. Envoyez-le au propriétaire du commerce.");
    } catch {
      setError("Impossible de copier le lien d’activation.");
    }
  }

  async function renewActivationLink(merchant) {
    setError("");
    setNotice("");
    setRenewingMerchantId(merchant.id);
    try {
      const response = await api.post(`/commercial/merchants/${merchant.id}/activation-link`);
      const updatedMerchant = response.data.data;
      setMerchants((current) => current.map((item) => item.id === merchant.id ? updatedMerchant : item));
      const url = updatedMerchant.owner?.activation_url;
      if (url) {
        try { await navigator.clipboard.writeText(url); } catch { /* The renewed link remains available in the card. */ }
      }
      setNotice("Nouveau lien créé. Il est valable pendant 7 jours, et il a été copié si le navigateur l’autorise.");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de renouveler le lien.");
    } finally {
      setRenewingMerchantId(null);
    }
  }

  async function shareLink(url, merchantName) {
    if (!navigator.share) return copyLink(url);
    try {
      await navigator.share({ title: "Activation OneFidel", text: `Bonjour, voici le lien pour activer le compte OneFidel de ${merchantName} :`, url });
    } catch (err) {
      if (err.name !== "AbortError") setError("Impossible de partager le lien.");
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-3 sm:p-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
        <Card className="flex items-center justify-between gap-3 p-3 sm:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/images/onefidel-icon.jpg" alt="OneFidel" className="h-9 w-9 rounded-lg object-contain" />
            <div className="min-w-0"><h1 className="truncate text-base font-bold text-[#171717] sm:text-lg">Espace Commercial</h1><p className="truncate text-xs text-[#171717]/55">{user?.name}</p></div>
          </div>
          <div className="flex shrink-0 items-center gap-2"><Link to="/commercial/settings" aria-label="Paramètres du compte" title="Paramètres du compte" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#171717]/10 bg-white text-[#5B3DF5] hover:bg-[#F7F7FA]"><Settings className="h-5 w-5"/></Link><button type="button" onClick={logout} aria-label="Déconnexion" title="Déconnexion" className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F43F5E] text-white hover:bg-[#E11D48]"><LogOut className="h-5 w-5" /></button></div>
        </Card>

        {notice && <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#166534]">{notice}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}

        <Card className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2"><Store className="h-4 w-4 text-[#5B3DF5]"/><h2 className="text-base font-bold text-[#171717]">Mes commerces</h2><span className="rounded-full bg-[#171717]/5 px-2 py-0.5 text-xs font-bold">{merchants.length}</span><Button type="button" variant="primary" className="ml-auto" onClick={() => { setError(""); setIsCreateOpen(true); }} disabled={!loading && stands.length === 0}><Plus className="h-4 w-4" />Ajouter un commerce</Button></div>
            {loading ? <p className="py-8 text-center text-sm text-[#171717]/55">Chargement...</p> : merchants.length === 0 ? <p className="rounded-xl bg-[#F7F7FA] p-4 text-sm text-[#171717]/55">Les commerces que vous créez apparaîtront ici.</p> : (
              <div className="flex max-h-[680px] flex-col gap-2 overflow-y-auto">
                {merchants.map((merchant) => {
                  const activationUrl = merchant.owner?.activation_url;
                  const standCode = merchant.stands?.[0]?.stand_code;
                  const active = merchant.status === "active";
                  return <article key={merchant.id} className="rounded-xl border border-[#171717]/10 p-3">
                    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-bold text-[#171717]">{merchant.name}</h3><p className="mt-1 flex items-center gap-1 truncate text-xs text-[#171717]/55"><MapPin className="h-3 w-3 shrink-0"/>{merchant.city} · {standCode || "Stand"}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${active ? "bg-[#19C37D]/15 text-[#15803D]" : "bg-amber-100 text-amber-700"}`}>{active ? "Activé" : "En attente"}</span></div>
                    {activationUrl && <div className="mt-3 flex gap-2"><Button type="button" variant="outline" className="h-9 flex-1 px-2 text-xs" onClick={() => copyLink(activationUrl)}><Copy className="h-3.5 w-3.5"/>Copier le lien</Button><Button type="button" variant="accent" className="h-9 flex-1 px-2 text-xs" onClick={() => shareLink(activationUrl, merchant.name)}><Share2 className="h-3.5 w-3.5"/>Envoyer</Button></div>}
                    {!activationUrl && active && <p className="mt-2 flex items-center gap-1 text-xs text-[#171717]/55"><Check className="h-3 w-3"/>Le propriétaire a activé son compte.</p>}
                    {!activationUrl && merchant.owner?.onboarding_pending && <div className="mt-3"><p className="mb-2 text-xs font-medium text-amber-700">Le lien a expiré. Renouvelez-le pour l’envoyer au propriétaire.</p><Button type="button" variant="outline" className="h-9 w-full px-2 text-xs" loading={renewingMerchantId === merchant.id} onClick={() => renewActivationLink(merchant)}><RotateCw className="h-3.5 w-3.5"/>Régénérer le lien (7 jours)</Button></div>}
                  </article>;
                })}
              </div>
            )}
        </Card>

        {isCreateOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#171717]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setIsCreateOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="create-merchant-title" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 id="create-merchant-title" className="text-base font-bold text-[#171717]">Ajouter un commerce</h2><p className="mt-1 text-xs text-[#171717]/60">Un stand disponible est obligatoire pour créer le compte.</p></div>
              <div className="flex shrink-0 items-center gap-2"><span className="rounded-full bg-[#5B3DF5]/10 px-2.5 py-1 text-xs font-bold text-[#5B3DF5]">{stands.length} stand(s)</span><button type="button" aria-label="Fermer" onClick={() => { setIsCreateOpen(false); setError(""); }} disabled={submitting} className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-[#171717]/55 hover:bg-[#F7F7FA] disabled:opacity-50">×</button></div>
            </div>
            {loading ? <p className="py-8 text-center text-sm text-[#171717]/55">Chargement...</p> : stands.length === 0 ? (
              <div className="rounded-xl bg-[#F7F7FA] p-4 text-sm font-medium text-[#171717]/65">Vous n’avez plus de stands disponibles. Contactez l’administrateur pour en recevoir.</div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <Input label="Nom du commerce *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={150} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <MerchantCategoryCombobox id="commercial-merchant-category" label="Catégorie *" value={form.category} onChange={(category) => setForm({ ...form, category })} />
                  <div className="[&>div>input]:pr-3"><CityCombobox label="Ville *" value={form.city} onChange={(city) => setForm({ ...form, city })} /></div>
                </div>
                <Input label="Nom du propriétaire *" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} required maxLength={150} />
                <Input type="tel" label="Téléphone du commerce (optionnel)" placeholder="06..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#171717]">Stand à attribuer *<select className="rounded-xl border border-[#171717]/15 bg-white px-3.5 py-2.5 text-sm font-normal" value={form.stand_id} onChange={(e) => setForm({ ...form, stand_id: e.target.value })} required><option value="">Choisir un de vos stands...</option>{stands.map((stand) => <option key={stand.id} value={stand.id}>{stand.stand_code}</option>)}</select></label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#171717]">Programme de fidélité<select className="rounded-xl border border-[#171717]/15 bg-white px-3.5 py-2.5 text-sm font-normal" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}><option value="TAMPONS">Tampons</option><option value="POINTS">Points</option></select></label>
                  {form.mode === "TAMPONS" ? <Input type="number" min="5" max="10" label="Tampons avant récompense" value={form.tampons_target} onChange={(e) => setForm({ ...form, tampons_target: e.target.value })} required /> : <Input type="number" min="1" label="Tranche en DH" value={form.points_dh_unit || "10"} onChange={(e) => setForm({ ...form, points_dh_unit: e.target.value })} required />}
                  {form.mode === "POINTS" && <Input type="number" min="1" label="Points par tranche" value={form.points_per_unit || "1"} onChange={(e) => setForm({ ...form, points_per_unit: e.target.value })} required />}
                </div>
                <Button type="submit" variant="primary" loading={submitting} disabled={!form.stand_id || stands.length === 0} className="mt-1 w-full"><Plus className="h-4 w-4" />Créer le compte et attribuer le stand</Button>
                <p className="text-xs leading-relaxed text-[#171717]/55">Le compte du propriétaire sera activé après vérification de son numéro par OTP. Le lien d’activation apparaîtra dans la liste.</p>
              </form>
            )}
          </section>
        </div>}
      </div>
    </main>
  );
}




