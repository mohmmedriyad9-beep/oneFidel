import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Layers, LogOut, Pencil, Plus, Power, PowerOff, QrCode, Share2, Store, Trash2, X } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

const TABS = [
  { id: "overview", label: "Vue Globale", icon: Layers },
  { id: "stands", label: "Stand Pool", icon: QrCode },
  { id: "merchants", label: "Commerçants", icon: Store },
];

const EMPTY_MERCHANT_FORM = {
  name: "",
  category: "cafe",
  city: "",
  phone: "",
  google_review_url: "",
  owner_name: "",
  owner_phone: "",
  owner_password: "",
  mode: "TAMPONS",
  tampons_target: "8",
  tampon_reward_label: "Offert (Gratuit)",
  points_dh_unit: "10",
  points_per_unit: "1",
  referral_sponsor_reward: "1",
  referral_welcome_reward: "1",
  stand_action: "",
  stand_id: "",
};

export function SuperAdminDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [stands, setStands] = useState([]);
  const [merchants, setMerchants] = useState([]);

  const [assignMap, setAssignMap] = useState({});

  const [merchantForm, setMerchantForm] = useState(EMPTY_MERCHANT_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [editingMerchant, setEditingMerchant] = useState(null);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [copiedActivation, setCopiedActivation] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    const [ovRes, stRes, meRes] = await Promise.all([
      api.get("/admin/overview"),
      api.get("/admin/stands"),
      api.get("/admin/merchants"),
    ]);
    setOverview(ovRes.data.data);
    setStands(stRes.data.data || []);
    setMerchants(meRes.data.data || []);
  }

  async function handleAssignStand(standId) {
    const merchantId = assignMap[standId];
    if (!merchantId) return;
    setNotice("");
    setError("");
    try {
      await api.patch(`/admin/stands/${standId}/assign`, { merchant_id: Number(merchantId) });
      setNotice("Stand attribué avec succès.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible d'attribuer ce stand.");
    }
  }

  async function handleUnassignStand(standId) {
    setNotice("");
    setError("");
    try {
      await api.patch(`/admin/stands/${standId}/unassign`);
      setNotice("Stand libéré et remis dans le pool.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de libérer ce stand.");
    }
  }

  function requestUnassignConfirmation(stand) {
    setPendingConfirmation({
      action: "unassign-stand",
      standId: stand.id,
      title: "Libérer ce stand ?",
      message: `Le stand ${stand.stand_code} sera remis dans le pool et pourra être attribué à un autre commerçant.`,
      confirmLabel: "Oui, libérer",
    });
  }

  async function handleSubmitMerchant(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      if (editingMerchant) {
        const payload = {
          name: merchantForm.name,
          category: merchantForm.category,
          city: merchantForm.city || null,
          phone: merchantForm.phone || null,
          google_review_url: merchantForm.google_review_url || null,
          owner_name: merchantForm.owner_name,
          mode: merchantForm.mode,
          tampons_target: merchantForm.mode === "TAMPONS" ? Number(merchantForm.tampons_target) : null,
          tampon_reward_label:
            merchantForm.mode === "TAMPONS" ? merchantForm.tampon_reward_label : null,
          points_dh_unit: merchantForm.mode === "POINTS" ? Number(merchantForm.points_dh_unit) : null,
          points_per_unit: merchantForm.mode === "POINTS" ? Number(merchantForm.points_per_unit) : null,
          referral_sponsor_reward: Number(merchantForm.referral_sponsor_reward || 0),
          referral_welcome_reward: Number(merchantForm.referral_welcome_reward || 0),
        };
        if (merchantForm.owner_phone) {
          payload.owner_phone = merchantForm.owner_phone;
        }
        if (merchantForm.owner_password) {
          payload.owner_password = merchantForm.owner_password;
        }
        await api.put(`/admin/merchants/${editingMerchant.id}`, payload);
        setNotice("Commerçant mis à jour avec succès.");
        setEditingMerchant(null);
      } else {
        const formData = new FormData();
        formData.append("name", merchantForm.name);
        formData.append("category", merchantForm.category);
        if (merchantForm.city) formData.append("city", merchantForm.city);
        if (merchantForm.phone) formData.append("phone", merchantForm.phone);
        if (merchantForm.google_review_url) {
          formData.append("google_review_url", merchantForm.google_review_url);
        }
        if (logoFile) formData.append("logo", logoFile);
        formData.append("owner_name", merchantForm.owner_name);
        formData.append("mode", merchantForm.mode);
        if (merchantForm.mode === "TAMPONS") {
          formData.append("tampons_target", merchantForm.tampons_target);
          formData.append("tampon_reward_label", merchantForm.tampon_reward_label);
        } else {
          formData.append("points_dh_unit", merchantForm.points_dh_unit);
          formData.append("points_per_unit", merchantForm.points_per_unit);
        }
        formData.append("referral_sponsor_reward", merchantForm.referral_sponsor_reward || "0");
        formData.append("referral_welcome_reward", merchantForm.referral_welcome_reward || "0");
        formData.append("stand_action", merchantForm.stand_action);
        if (merchantForm.stand_action === "existing") {
          formData.append("stand_id", merchantForm.stand_id);
        }
        await api.post("/admin/merchants", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setNotice(
          merchantForm.stand_action === "new"
            ? "Commerçant créé avec un nouveau stand."
            : "Commerçant créé avec le stand sélectionné."
        );
      }

      setMerchantForm(EMPTY_MERCHANT_FORM);
      setLogoFile(null);
      setEditingMerchant(null);
      setMerchantModalOpen(false);
      loadAll();
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Erreur lors de l'enregistrement.");
    }
  }

  async function handleToggleMerchantStatus(merchant) {
    const nextStatus = merchant.status === "active" ? "inactive" : "active";
    await api.put(`/admin/merchants/${merchant.id}`, { status: nextStatus });
    setNotice(
      nextStatus === "inactive"
        ? "Commerçant désactivé et stands libérés."
        : "Commerçant réactivé."
    );
    loadAll();
  }

  async function handleDeleteMerchant(merchantId) {
    try {
      await api.delete(`/admin/merchants/${merchantId}`);
      if (editingMerchant?.id === merchantId) {
        cancelEditMerchant();
      }
      setNotice("Commerçant supprimé et stands libérés.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de supprimer ce commerçant.");
    }
  }

  function requestDeleteConfirmation(merchant) {
    setPendingConfirmation({
      action: "delete-merchant",
      merchantId: merchant.id,
      title: "Supprimer ce commerçant ?",
      message: `${merchant.name} sera supprimé et son stand sera remis dans le pool.`,
      confirmLabel: "Oui, supprimer",
    });
  }

  async function confirmPendingAction() {
    const confirmation = pendingConfirmation;
    setPendingConfirmation(null);

    if (confirmation?.action === "delete-merchant") {
      await handleDeleteMerchant(confirmation.merchantId);
    } else if (confirmation?.action === "unassign-stand") {
      await handleUnassignStand(confirmation.standId);
    }
  }

  function openEditMerchant(merchant) {
    setNotice("");
    setError("");
    setEditingMerchant(merchant);
    setMerchantForm({
      name: merchant.name || "",
      category: merchant.category || "cafe",
      city: merchant.city || "",
      phone: merchant.phone || "",
      google_review_url: merchant.google_review_url || "",
      owner_name: merchant.owner?.name || "",
      owner_phone: merchant.owner?.phone || "",
      owner_password: "",
      mode: merchant.loyalty_program?.mode || "TAMPONS",
      tampons_target: String(merchant.loyalty_program?.tampons_target ?? 8),
      tampon_reward_label: merchant.loyalty_program?.tampon_reward_label || "Offert (Gratuit)",
      points_dh_unit: String(merchant.loyalty_program?.points_dh_unit ?? 10),
      points_per_unit: String(merchant.loyalty_program?.points_per_unit ?? 1),
      referral_sponsor_reward: String(merchant.loyalty_program?.referral_sponsor_reward ?? 1),
      referral_welcome_reward: String(merchant.loyalty_program?.referral_welcome_reward ?? 1),
    });
    setMerchantModalOpen(true);
  }

  function openNewMerchant() {
    setNotice("");
    setError("");
    setEditingMerchant(null);
    setMerchantForm(EMPTY_MERCHANT_FORM);
    setLogoFile(null);
    setMerchantModalOpen(true);
  }

  function cancelEditMerchant() {
    setEditingMerchant(null);
    setMerchantForm(EMPTY_MERCHANT_FORM);
    setLogoFile(null);
    setError("");
    setMerchantModalOpen(false);
  }

  async function handleCopyActivation(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedActivation(true);
      setTimeout(() => setCopiedActivation(false), 2000);
    } catch {
      setError("Impossible de copier le lien d'activation.");
    }
  }

  async function handleShareActivation(url) {
    if (!navigator.share) {
      await handleCopyActivation(url);
      return;
    }

    try {
      await navigator.share({
        title: "Activation OneFidel",
        text: "Bonjour ! Voici votre lien pour activer votre espace OneFidel :",
        url,
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        setError("Impossible de partager le lien d'activation.");
      }
    }
  }

  const availableStands = stands.filter((stand) => stand.status === "available");
  const activeMerchants = merchants.filter(
    (merchant) => merchant.status === "active" && !merchant.stands?.length
  );

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-4 py-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        {/* Header */}
        <Card className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/onefidel-logo-full.jpg"
              alt="OneFidel"
              className="h-8 w-auto object-contain"
            />
            <Badge variant="purple">SUPER ADMIN</Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#171717]/70">{user?.email}</span>
            <Button variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        </Card>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setNotice("");
                  setError("");
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#5B3DF5] text-[#FFFFFF]"
                    : "bg-[#FFFFFF] text-[#171717]/75 border border-[#171717]/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#19C37D]">
            {notice}
          </div>
        )}
        {error && !merchantModalOpen && (
          <div className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#171717]">
            {error}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && overview && (
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Commerçants actifs</p>
              <p className="mt-1 text-3xl font-bold text-[#5B3DF5]">
                {overview.merchants.active}{" "}
                <span className="text-sm font-semibold text-[#171717]/50">
                  / {overview.merchants.total}
                </span>
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Stands disponibles</p>
              <p className="mt-1 text-3xl font-bold text-[#19C37D]">
                {overview.stands.available}{" "}
                <span className="text-sm font-semibold text-[#171717]/50">
                  / {overview.stands.total}
                </span>
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Cartes clients</p>
              <p className="mt-1 text-3xl font-bold text-[#171717]">{overview.total_passes}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Transactions</p>
              <p className="mt-1 text-3xl font-bold text-[#171717]">
                {overview.total_transactions}
              </p>
            </Card>
          </div>
        )}

        {/* TAB 2: STAND POOL */}
        {activeTab === "stands" && (
          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="mb-3 text-base font-bold text-[#171717]">Pool des Stands</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/10 text-xs text-[#171717]/60">
                      <th className="py-2 pr-4">Code</th>
                      <th className="py-2 pr-4">Statut</th>
                      <th className="py-2 pr-4">Commerçant</th>
                      <th className="py-2 pr-4">Lien QR</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stands.map((stand) => (
                      <tr key={stand.id} className="border-b border-[#171717]/5">
                        <td className="py-3 pr-4 font-bold text-[#171717]">{stand.stand_code}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={stand.status === "assigned" ? "purple" : "green"}>
                            {stand.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs font-semibold">
                          {stand.assigned_merchant?.name || "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <a
                            href={`/s/${stand.stand_code}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5] hover:underline"
                          >
                            /s/{stand.stand_code} <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                        <td className="py-3">
                          {stand.status === "assigned" ? (
                            <Button
                              variant="outline"
                              onClick={() => requestUnassignConfirmation(stand)}
                            >
                              Libérer
                            </Button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <select
                                className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#171717]"
                                value={assignMap[stand.id] || ""}
                                onChange={(e) =>
                                  setAssignMap({ ...assignMap, [stand.id]: e.target.value })
                                }
                              >
                                <option value="">Choisir commerçant...</option>
                                {activeMerchants.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                              <Button
                                variant="accent"
                                disabled={!assignMap[stand.id]}
                                onClick={() => handleAssignStand(stand.id)}
                              >
                                Attribuer
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 3: MERCHANTS */}
        {activeTab === "merchants" && (
          <div className="grid gap-4 lg:grid-cols-5">
            {merchantModalOpen && (
              <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#171717]/50 p-4 sm:items-center">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="merchant-form-title"
                  className="w-full max-w-2xl"
                >
                  <Card className="max-h-[calc(100vh-2rem)] overflow-y-auto p-6">
                    {error && (
                      <div className="mb-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-sm font-semibold text-[#171717]">
                        {error}
                      </div>
                    )}
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 id="merchant-form-title" className="text-base font-bold text-[#171717]">
                  {editingMerchant
                    ? `Modifier : ${editingMerchant.name}`
                    : "Onboarding Done-For-You (300 DH)"}
                </h2>
                      <button
                        type="button"
                        title="Fermer"
                        aria-label="Fermer"
                        onClick={cancelEditMerchant}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717]/60 hover:bg-[#F7F7FA] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <form onSubmit={handleSubmitMerchant} className="flex flex-col gap-3">
                <Input
                  label="Nom du commerce *"
                  value={merchantForm.name}
                  onChange={(e) => setMerchantForm({ ...merchantForm, name: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-[#171717]">Catégorie</label>
                    <select
                      className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm"
                      value={merchantForm.category}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, category: e.target.value })
                      }
                    >
                      <option value="cafe">Café</option>
                      <option value="barbershop">Barbershop</option>
                      <option value="beauty_salon">Beauty Salon</option>
                      <option value="restaurant">Restaurant</option>
                      <option value="clothing">Clothing Store</option>
                      <option value="supermarket">Supermarket</option>
                      <option value="car_wash">Lavage Auto</option>
                    </select>
                  </div>
                  <Input
                    label="Ville"
                    value={merchantForm.city}
                    onChange={(e) => setMerchantForm({ ...merchantForm, city: e.target.value })}
                  />
                </div>
                <Input
                  label="Lien Google Review (si disponible)"
                  placeholder="https://g.page/..."
                  value={merchantForm.google_review_url}
                  onChange={(e) =>
                    setMerchantForm({ ...merchantForm, google_review_url: e.target.value })
                  }
                />
                {!editingMerchant && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-[#171717]">
                      Logo du commerce (optionnel)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                      className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2 text-xs text-[#171717]"
                    />
                  </div>
                )}
                {!editingMerchant && (
                  <>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="mb-1 text-sm font-semibold text-[#171717]">
                        Stand du commerçant *
                      </legend>
                      <label className="flex items-center gap-2 rounded-xl border border-[#171717]/15 px-3 py-2.5 text-sm">
                        <input
                          type="radio"
                          name="stand_action"
                          value="existing"
                          checked={merchantForm.stand_action === "existing"}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_action: e.target.value })
                          }
                          disabled={availableStands.length === 0}
                          required
                        />
                        <span>Utiliser un stand disponible</span>
                      </label>
                      {merchantForm.stand_action === "existing" && (
                        <select
                          className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm"
                          value={merchantForm.stand_id}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_id: e.target.value })
                          }
                          required
                        >
                          <option value="">Choisir un stand...</option>
                          {availableStands.map((stand) => (
                            <option key={stand.id} value={stand.id}>
                              {stand.stand_code}
                            </option>
                          ))}
                        </select>
                      )}
                      <label className="flex items-center gap-2 rounded-xl border border-[#171717]/15 px-3 py-2.5 text-sm">
                        <input
                          type="radio"
                          name="stand_action"
                          value="new"
                          checked={merchantForm.stand_action === "new"}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_action: e.target.value })
                          }
                          required
                        />
                        <span>Créer un nouveau stand</span>
                      </label>
                    </fieldset>
                    <hr className="my-1 border-[#171717]/10" />
                  </>
                )}
                {editingMerchant && <hr className="my-1 border-[#171717]/10" />}
                <Input
                  label="Nom du Propriétaire *"
                  value={merchantForm.owner_name}
                  onChange={(e) =>
                    setMerchantForm({ ...merchantForm, owner_name: e.target.value })
                  }
                  required
                />
                {editingMerchant && !editingMerchant.owner?.onboarding_pending && (
                  <>
                    <Input
                      type="tel"
                      label="Téléphone Propriétaire *"
                      value={merchantForm.owner_phone}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, owner_phone: e.target.value })
                      }
                      required
                    />
                    <Input
                      type="password"
                      label="Nouveau mot de passe (optionnel)"
                      placeholder="Laisser vide pour ne pas changer"
                      value={merchantForm.owner_password}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, owner_password: e.target.value })
                      }
                    />
                  </>
                )}
                <hr className="my-1 border-[#171717]/10" />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-[#171717]">Mode de fidélité</label>
                  <select
                    className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm"
                    value={merchantForm.mode}
                    onChange={(e) => setMerchantForm({ ...merchantForm, mode: e.target.value })}
                  >
                    <option value="TAMPONS">TAMPONS (5 à 10)</option>
                    <option value="POINTS">POINTS (DH → Points)</option>
                  </select>
                </div>

                {merchantForm.mode === "TAMPONS" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={5}
                      max={10}
                      label="Tampons (5-10)"
                      value={merchantForm.tampons_target}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, tampons_target: e.target.value })
                      }
                    />
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-[#171717]">Récompense</label>
                      <select
                        className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#171717]"
                        value={merchantForm.tampon_reward_label}
                        onChange={(e) =>
                          setMerchantForm({
                            ...merchantForm,
                            tampon_reward_label: e.target.value,
                          })
                        }
                      >
                        {merchantForm.tampon_reward_label &&
                          !["Offert (Gratuit)", "-50%"].includes(
                            merchantForm.tampon_reward_label
                          ) && (
                            <option value={merchantForm.tampon_reward_label}>
                              {merchantForm.tampon_reward_label}
                            </option>
                          )}
                        <option value="Offert (Gratuit)">Offert (Gratuit)</option>
                        <option value="-50%">-50%</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={1}
                      label="Tranche DH"
                      value={merchantForm.points_dh_unit}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, points_dh_unit: e.target.value })
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      label="Points / tranche"
                      value={merchantForm.points_per_unit}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, points_per_unit: e.target.value })
                      }
                    />
                  </div>
                )}

                <Button type="submit" variant="primary" className="mt-2">
                  {editingMerchant ? "Enregistrer les modifications" : "Créer le commerçant"}
                </Button>
                    </form>
                  </Card>
                </div>
              </div>
            )}

            <Card className="lg:col-span-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#171717]">Commerçants inscrits</h2>
                <Button variant="primary" onClick={openNewMerchant}>
                  <Plus className="h-4 w-4" />
                  Ajouter commerçant
                </Button>
              </div>
              <div className="flex flex-col gap-3">
                {merchants.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F7FA] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#171717]">{m.name}</h3>
                        <Badge variant={m.status === "active" ? "green" : "neutral"}>
                          {m.status}
                        </Badge>
                        {m.loyalty_program && (
                          <Badge variant="purple">{m.loyalty_program.mode}</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#171717]/65">
                        {m.category} {m.city ? `• ${m.city}` : ""} • Propriétaire:{" "}
                        {m.owner?.name || "—"} • Stands:{" "}
                        {m.stands?.length > 0
                          ? m.stands.map((s) => s.stand_code).join(", ")
                          : "Aucun"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.owner?.activation_url && (
                        <>
                          <Button
                            variant="outline"
                            className="h-11 w-11 p-0"
                            title={copiedActivation ? "Lien copié" : "Copier le lien d'activation"}
                            aria-label="Copier le lien d'activation"
                            onClick={() => handleCopyActivation(m.owner.activation_url)}
                          >
                            {copiedActivation ? (
                              <Check className="h-6 w-6 text-[#19C37D]" />
                            ) : (
                              <Copy className="h-6 w-6" />
                            )}
                          </Button>
                          <Button
                            variant="accent"
                            className="h-11 w-11 p-0"
                            title="Partager le lien d'activation"
                            aria-label="Partager le lien d'activation"
                            onClick={() => handleShareActivation(m.owner.activation_url)}
                          >
                            <Share2 className="h-6 w-6" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="secondary"
                        className="h-11 w-11 p-0"
                        title="Modifier le commerçant"
                        aria-label="Modifier le commerçant"
                        onClick={() => openEditMerchant(m)}
                      >
                        <Pencil className="h-6 w-6" />
                      </Button>
                      <Button
                        variant="outline"
                        className="h-11 w-11 p-0"
                        title={m.status === "active" ? "Désactiver le commerçant" : "Activer le commerçant"}
                        aria-label={m.status === "active" ? "Désactiver le commerçant" : "Activer le commerçant"}
                        onClick={() => handleToggleMerchantStatus(m)}
                      >
                        {m.status === "active" ? (
                          <PowerOff className="h-6 w-6" />
                        ) : (
                          <Power className="h-6 w-6" />
                        )}
                      </Button>
                      <button
                        onClick={() => requestDeleteConfirmation(m)}
                        className="text-[#171717]/50 hover:text-[#171717] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
      {pendingConfirmation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-message"
            className="w-full max-w-md"
          >
            <Card className="p-6">
              <h2 id="confirmation-title" className="text-base font-bold text-[#171717]">
                {pendingConfirmation.title}
              </h2>
              <p id="confirmation-message" className="mt-2 text-sm text-[#171717]/70">
                {pendingConfirmation.message}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setPendingConfirmation(null)}>
                  Non
                </Button>
                <Button variant="primary" onClick={confirmPendingAction}>
                  {pendingConfirmation.confirmLabel}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </main>
  );
}
