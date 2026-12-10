import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Bell, Clock, Gift, LogOut, Pencil, QrCode, Settings, Share2, Copy, Store, Trash2, Users, X, CircleCheck, CircleX } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";
import { MerchantSettingsPage } from "./MerchantSettingsPage";
import { LocationPicker } from "./LocationPicker";

const TABS = [
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "customers", label: "Clients", icon: Users },
  { id: "program", label: "Programme de fidélité", icon: Gift },
  { id: "staff", label: "Caissiers", icon: Settings },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Paramètres", icon: Store },
];

export function MerchantDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("analytics");

  const [analytics, setAnalytics] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [program, setProgram] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [logs, setLogs] = useState([]);

  // Forms
  const [staffForm, setStaffForm] = useState({ name: "" });
  const [staffDialog, setStaffDialog] = useState(null);
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffDeleteTarget, setStaffDeleteTarget] = useState(null);
  const [staffDeleting, setStaffDeleting] = useState(false);
  const [hoursForm, setHoursForm] = useState({
    work_start_time: user?.merchant?.work_start_time || "",
    work_end_time: user?.merchant?.work_end_time || "",
  });
  const [broadcastBody, setBroadcastBody] = useState("");
  const [geoForm, setGeoForm] = useState({
    latitude: "",
    longitude: "",
    geofence_message: "",
  });

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadAnalytics();
    loadProgram();
    loadStaff();
    loadLogs();
    loadGeoSettings();
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [search]);

  async function loadAnalytics() {
    const res = await api.get("/merchant/analytics");
    setAnalytics(res.data.data);
  }

  async function loadCustomers() {
    const res = await api.get("/merchant/customers", {
      params: search ? { search } : {},
    });
    setCustomers(res.data.data || []);
  }

  async function loadProgram() {
    const res = await api.get("/merchant/loyalty-program");
    setProgram(res.data.data);
  }

  async function loadStaff() {
    const res = await api.get("/merchant/staff");
    setStaffList(res.data.data || []);
  }

  async function loadLogs() {
    const res = await api.get("/merchant/notifications/logs");
    setLogs(res.data.data || []);
  }

  async function handleUpdateProgram(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      const res = await api.put("/merchant/loyalty-program", {
        points_dh_unit: program.points_dh_unit,
        points_per_unit: program.points_per_unit,
        points_per_dh: Number(program.points_per_dh || 10),
        tampons_target: program.tampons_target,
        tampon_reward_label: program.tampon_reward_label,
        referral_sponsor_reward: program.referral_sponsor_reward,
        referral_welcome_reward: program.referral_welcome_reward,
      });
      setProgram(res.data.data);
      setNotice("Programme de fidélité mis à jour.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour.");
    }
  }

  function openCreateStaffDialog() {
    setStaffForm({ name: "" });
    setHoursForm({
      work_start_time: user?.merchant?.work_start_time || "",
      work_end_time: user?.merchant?.work_end_time || "",
    });
    setNotice("");
    setError("");
    setStaffDialog({ mode: "create" });
  }

  function openEditStaffDialog(member) {
    setStaffForm({ name: member.name || "" });
    setHoursForm({
      work_start_time: member.work_start_time || "",
      work_end_time: member.work_end_time || "",
    });
    setNotice("");
    setError("");
    setStaffDialog({ mode: "edit", member });
  }

  async function handleSaveStaff(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setStaffSaving(true);

    try {
      if (staffDialog?.mode === "edit") {
        await api.patch("/merchant/staff/" + staffDialog.member.id, {
          name: staffForm.name,
          work_start_time: hoursForm.work_start_time || null,
          work_end_time: hoursForm.work_end_time || null,
        });
        await loadStaff();
        setStaffDialog(null);
        setNotice("Informations du caissier mises à jour.");
      } else {
        await api.post("/merchant/staff", {
          name: staffForm.name,
          work_start_time: hoursForm.work_start_time || null,
          work_end_time: hoursForm.work_end_time || null,
        });
        setStaffDialog(null);
        setNotice("Caissier ajouté. Il apparaît maintenant dans la liste.");
        try {
          await loadStaff();
        } catch {
          setError("Caissier ajouté, mais la liste n'a pas pu être actualisée.");
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (staffDialog?.mode === "edit"
            ? "Erreur lors de la modification du caissier."
            : "Erreur lors de la création du caissier.")
      );
    } finally {
      setStaffSaving(false);
    }
  }

  async function handleCopyActivationLink(member) {
    const url = member.activation_url;
    if (!url) return;

    try {
      await navigator.clipboard.writeText(url);
      setNotice("Lien d’activation copié.");
      setError("");
    } catch {
      setError("Impossible de copier le lien d’activation.");
      setNotice("");
    }
  }

  async function handleShareActivationLink(member) {
    const url = member.activation_url;
    if (!url) return;

    const shareData = {
      title: "Activation du compte caissier OneFidel",
      text: `Lien d’activation pour ${member.name}`,
      url,
    };

    try {
      if (typeof navigator.share === "function") {
        await navigator.share(shareData);
        return;
      }

      await navigator.clipboard.writeText(url);
      setNotice("Lien copié. Vous pouvez le partager où vous voulez.");
      setError("");
    } catch (err) {
      if (err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setNotice("Lien copié. Vous pouvez le partager où vous voulez.");
        setError("");
      } catch {
        setError("Impossible de partager ou copier le lien d’activation.");
      }
    }
  }

  async function handleToggleStaff(member) {
    await api.patch(`/merchant/staff/${member.id}`, { is_active: !member.is_active });
    loadStaff();
  }

  async function handleDeleteStaff() {
    if (!staffDeleteTarget) return;

    setStaffDeleting(true);
    setError("");
    try {
      await api.delete("/merchant/staff/" + staffDeleteTarget.id);
      setStaffDeleteTarget(null);
      setNotice("Caissier supprimé.");
      await loadStaff();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la suppression du caissier.");
    } finally {
      setStaffDeleting(false);
    }
  }

  async function handleBroadcast(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      await api.post("/merchant/notifications/broadcast", { message_body: broadcastBody });
      setBroadcastBody("");
      loadLogs();
      setNotice("Campagne envoyée et enregistrée.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi.");
    }
  }

  async function loadGeoSettings() {
    try {
      const res = await api.get("/merchant/notifications/settings");
      setGeoForm((current) => ({
        ...current,
        latitude: res.data.data.latitude ?? "",
        longitude: res.data.data.longitude ?? "",
        geofence_message: res.data.data.geofence_message || "",
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger la géolocalisation.");
    }
  }

  async function handleGeoSave(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      await api.put("/merchant/notifications/settings", {
        latitude: geoForm.latitude !== "" ? Number(geoForm.latitude) : null,
        longitude: geoForm.longitude !== "" ? Number(geoForm.longitude) : null,
        geofence_message: geoForm.geofence_message || null,
      });
      setNotice("Paramètres enregistrés.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'enregistrement.");
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-4 py-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        {/* Header */}
        <Card className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/onefidel-logo-full.jpg"
              alt="OneFidel"
              className="h-8 w-auto object-contain"
            />
            <div className="border-l border-[#171717]/10 pl-3">
              <p className="text-xs font-semibold text-[#5B3DF5]">
                {user?.merchant?.name || "Espace Commerçant"}
              </p>
              <p className="text-sm font-bold text-[#171717]">{user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/scanner">
              <Button variant="accent">
                <QrCode className="h-4 w-4" />
                Ouvrir Scanner
              </Button>
            </Link>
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
                    : "bg-[#FFFFFF] text-[#171717]/75 border border-[#171717]/10 hover:bg-[#FFFFFF]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice && !staffDialog && (
          <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#19C37D]">
            {notice}
          </div>
        )}
        {error && !staffDialog && (
          <div className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#171717]">
            {error}
          </div>
        )}

        {/* TAB 1: ANALYTICS */}
        {activeTab === "analytics" && analytics && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Clients actifs</p>
              <p className="mt-1 text-3xl font-bold text-[#5B3DF5]">{analytics.total_customers}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Visites enregistrées</p>
              <p className="mt-1 text-3xl font-bold text-[#171717]">{analytics.total_visits}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Récompenses offertes</p>
              <p className="mt-1 text-3xl font-bold text-[#19C37D]">{analytics.total_redemptions}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Parrainages validés</p>
              <p className="mt-1 text-2xl font-bold text-[#171717]">
                {analytics.referrals.rewarded}{" "}
                <span className="text-xs font-semibold text-[#171717]/50">
                  ({analytics.referrals.pending} en attente)
                </span>
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Anniversaires ce mois</p>
              <p className="mt-1 text-2xl font-bold text-[#171717]">
                {analytics.birthdays_this_month}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-[#171717]/60">Inactifs (+30 jours)</p>
              <p className="mt-1 text-2xl font-bold text-[#171717]">{analytics.inactive_30_days}</p>
            </Card>
          </div>
        )}

        {/* TAB 2: CUSTOMERS */}
        {activeTab === "customers" && (
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#171717]">Clients fidèles</h2>
              <div className="w-full sm:w-64">
                <Input
                  placeholder="Rechercher nom / tél..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#171717]/10 text-xs text-[#171717]/60">
                    <th className="py-2 pr-4">Client</th>
                    <th className="py-2 pr-4">Contact</th>
                    <th className="py-2 pr-4">Solde</th>
                    <th className="py-2">Code Pass</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((pass) => (
                    <tr key={pass.id} className="border-b border-[#171717]/5">
                      <td className="py-2.5 pr-4 font-semibold">{pass.customer?.full_name}</td>
                      <td className="py-2.5 pr-4 text-xs text-[#171717]/70">
                        {pass.customer?.phone || pass.customer?.email}
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-[#5B3DF5]">
                        {program?.mode === "TAMPONS"
                          ? `${pass.stamps_count} / ${program?.tampons_target}`
                          : `${pass.points_balance} pts`}
                      </td>
                      <td className="py-2.5 text-xs font-semibold">{pass.pass_code}</td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-[#171717]/50">
                        Aucun client trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* TAB 3: PROGRAM & REWARDS */}
        {activeTab === "program" && program && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#171717]">Programme ({program.mode})</h2>
                <Badge variant="purple">{program.mode}</Badge>
              </div>
              <form onSubmit={handleUpdateProgram} className="flex flex-col gap-3">
                {program.mode === "TAMPONS" ? (
                  <>
                    <Input
                      type="number"
                      min={5}
                      max={10}
                      label="Nombre de tampons (5 à 10)"
                      value={program.tampons_target || 8}
                      onChange={(e) =>
                        setProgram({ ...program, tampons_target: Number(e.target.value) })
                      }
                    />
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-[#171717]">Récompense finale</label>
                      <select
                        className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#171717]"
                        value={program.tampon_reward_label || "Offert (Gratuit)"}
                        onChange={(e) =>
                          setProgram({ ...program, tampon_reward_label: e.target.value })
                        }
                      >
                        {program.tampon_reward_label &&
                          !["Offert (Gratuit)", "-50%"].includes(program.tampon_reward_label) && (
                            <option value={program.tampon_reward_label}>
                              {program.tampon_reward_label}
                            </option>
                          )}
                        <option value="Offert (Gratuit)">Offert (Gratuit)</option>
                        <option value="-50%">-50%</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <Input
                      type="number"
                      min={1}
                      label="Tranche en DH (ex: 10 DH)"
                      value={program.points_dh_unit || 10}
                      onChange={(e) =>
                        setProgram({ ...program, points_dh_unit: Number(e.target.value) })
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      label="Points par tranche"
                      value={program.points_per_unit || 1}
                      onChange={(e) =>
                        setProgram({ ...program, points_per_unit: Number(e.target.value) })
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      label="Points nécessaires pour 1 DH (ex: 10 points = 1 DH)"
                      value={program.points_per_dh || 10}
                      onChange={(e) =>
                        setProgram({ ...program, points_per_dh: Number(e.target.value) })
                      }
                    />
                    <p className="text-xs text-[#171717]/60">
                      Le client peut utiliser le nombre de points qu’il souhaite, dans la limite du montant de son achat.
                    </p>
                  </>
                )}
                <Input
                  type="number"
                  min={0}
                  label="Bonus Parrain (A)"
                  value={program.referral_sponsor_reward}
                  onChange={(e) =>
                    setProgram({ ...program, referral_sponsor_reward: Number(e.target.value) })
                  }
                />
                <Input
                  type="number"
                  min={0}
                  label="Bonus Bienvenue Filleul (B)"
                  value={program.referral_welcome_reward}
                  onChange={(e) =>
                    setProgram({ ...program, referral_welcome_reward: Number(e.target.value) })
                  }
                />
                <Button type="submit" variant="primary" className="mt-2">
                  Enregistrer
                </Button>
              </form>
            </Card>

          </div>
        )}

        {/* TAB 4: STAFF */}
        {activeTab === "staff" && (
          <div className="flex flex-col gap-4">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#171717]">Équipe Caissiers</h2>
                  <p className="mt-1 text-xs text-[#171717]/60">
                    Gérez les accès et les informations de votre équipe.
                  </p>
                </div>
                <Button variant="primary" onClick={openCreateStaffDialog}>
                  <Users className="h-4 w-4" />
                  Ajouter un caissier
                </Button>
              </div>

              <div className="mt-4 flex flex-col gap-2.5">
                {staffList.map((member) => (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F7FA] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717]">{member.name}</p>
                      <p className="text-xs text-[#171717]/60">
                        {member.phone || "En attente d'activation OTP"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {member.activation_url && (
                        <>
                          <Button
                            variant="outline"
                            title="Copier le lien"
                            aria-label="Copier le lien"
                            className="h-10 w-10 !p-0"
                            onClick={() => handleCopyActivationLink(member)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            title="Partager le lien"
                            aria-label="Partager le lien"
                            className="h-10 w-10 !p-0"
                            onClick={() => handleShareActivationLink(member)}
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline"
                        title="Modifier le caissier"
                        aria-label="Modifier le caissier"
                        className="h-10 w-10 !p-0"
                        onClick={() => openEditStaffDialog(member)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        title={member.is_active ? "Désactiver le caissier" : "Activer le caissier"}
                        aria-label={member.is_active ? "Désactiver le caissier" : "Activer le caissier"}
                        className="h-10 w-10 !p-0"
                        onClick={() => handleToggleStaff(member)}
                      >
                        {member.is_active
                          ? <CircleCheck className="h-4 w-4 text-[#19C37D]" />
                          : <CircleX className="h-4 w-4 text-[#171717]/50" />}
                      </Button>
                      <button
                        type="button"
                        title={"Supprimer " + member.name}
                        aria-label={"Supprimer " + member.name}
                        onClick={() => {
                          setError("");
                          setStaffDeleteTarget(member);
                        }}
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#171717]/15 bg-white text-[#171717]/50 transition hover:bg-[#F7F7FA] hover:text-[#171717]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {staffList.length === 0 && (
                  <p className="rounded-xl bg-[#F7F7FA] px-4 py-5 text-sm text-[#171717]/55">
                    Aucun caissier enregistré.
                  </p>
                )}
              </div>
            </Card>

            {staffDeleteTarget && (
              <div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/50 p-4"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget && !staffDeleting) {
                    setStaffDeleteTarget(null);
                  }
                }}
              >
                <section
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="staff-delete-title"
                  aria-describedby="staff-delete-description"
                  className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
                >
                  <h2 id="staff-delete-title" className="text-lg font-bold text-[#171717]">
                    Supprimer le caissier ?
                  </h2>
                  <p id="staff-delete-description" className="mt-2 text-sm text-[#171717]/65">
                    Êtes-vous sûr de vouloir supprimer <strong>{staffDeleteTarget.name}</strong> ?
                    Cette action est définitive.
                  </p>
                  {error && (
                    <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                      {error}
                    </p>
                  )}
                  <div className="mt-5 flex justify-end gap-2">
                    <Button
                      variant="outline"
                      disabled={staffDeleting}
                      onClick={() => setStaffDeleteTarget(null)}
                    >
                      Non, revenir
                    </Button>
                    <Button
                      variant="primary"
                      loading={staffDeleting}
                      className="bg-red-600 hover:bg-red-700"
                      onClick={handleDeleteStaff}
                    >
                      Oui, supprimer
                    </Button>
                  </div>
                </section>
              </div>
            )}

            {staffDialog && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/50 p-4"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setStaffDialog(null);
                }}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="staff-dialog-title"
                  className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
                >
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                      <h2 id="staff-dialog-title" className="text-lg font-bold text-[#171717]">
                        {staffDialog.mode === "edit" ? "Modifier un caissier" : "Ajouter un Caissier"}
                      </h2>
                      <p className="mt-1 text-sm text-[#171717]/60">
                        {staffDialog.mode === "edit"
                          ? "Modifiez les informations et les horaires de ce caissier."
                          : "Créez son accès au scanner et définissez ses horaires."}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Fermer"
                      onClick={() => setStaffDialog(null)}
                      className="rounded-lg p-2 text-[#171717]/60 hover:bg-[#F7F7FA]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {notice && (
                    <div className="mb-4 rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#19C37D]">
                      {notice}
                    </div>
                  )}
                  {error && (
                    <div className="mb-4 rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#171717]">
                      {error}
                    </div>
                  )}

                  <form id="staff-create-form" onSubmit={handleSaveStaff} className="flex flex-col gap-3">
                    <Input
                      label="Nom complet *"
                      placeholder="Ex: Youssef Caissier"
                      value={staffForm.name}
                      onChange={(e) => setStaffForm({ name: e.target.value })}
                      required
                    />

                  </form>

                  <div className="mt-6 border-t border-[#171717]/10 pt-5">
                      <div className="mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#5B3DF5]" />
                        <h3 className="text-base font-bold text-[#171717]">
                          Horaires d’accès du scanner
                        </h3>
                      </div>
                      <p className="mb-3 text-xs text-[#171717]/60">
                        En dehors de ces horaires, l'accès scanner de ce caissier est bloqué automatiquement.
                        Choisissez 24h/24 pour autoriser l'accès à toute heure.
                      </p>
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            type="time"
                            label="Ouverture"
                            value={hoursForm.work_start_time}
                            onChange={(e) =>
                              setHoursForm({ ...hoursForm, work_start_time: e.target.value })
                            }
                          />
                          <Input
                            type="time"
                            label="Fermeture"
                            value={hoursForm.work_end_time}
                            onChange={(e) =>
                              setHoursForm({ ...hoursForm, work_end_time: e.target.value })
                            }
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setHoursForm({ work_start_time: "", work_end_time: "" })}
                        >
                          24h/24
                        </Button>
                      </div>
                    </div>
                  <Button
                    type="submit"
                    form="staff-create-form"
                    variant={staffDialog.mode === "create" ? "accent" : "primary"}
                    loading={staffSaving}
                    className="mt-5 w-full"
                  >
                    {staffDialog.mode === "create"
                      ? "Ajouter le caissier et générer son lien"
                      : "Enregistrer les modifications"}
                  </Button>
                </section>
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && <MerchantSettingsPage />}

        {/* TAB 5: NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-base font-bold text-[#171717]">Broadcast Promotionnel</h2>
              <form onSubmit={handleBroadcast} className="flex flex-col gap-3">
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-[#171717]/15 bg-[#FFFFFF] p-3 text-sm text-[#171717] focus:border-[#5B3DF5] focus:outline-none"
                  placeholder="Ex: -20% ce week-end sur tout le menu !"
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary">
                  Envoyer aux porteurs de carte
                </Button>
              </form>

              <div className="mt-5 flex flex-col gap-2">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-xl bg-[#F7F7FA] p-3 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span>{log.channel}</span>
                      <Badge variant="green">
                        {log.sent_count}/{log.target_count}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[#171717]/75">{log.message_body}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="mb-3 text-base font-bold text-[#171717]">
                Géolocalisation
              </h2>
              <form onSubmit={handleGeoSave} className="flex flex-col gap-3">
                <LocationPicker
                  value={geoForm}
                  onChange={(coordinates) =>
                    setGeoForm((current) => ({ ...current, ...coordinates }))
                  }
                />
                <Input
                  label="Message de proximité"
                  placeholder="Vous êtes près de notre boutique !"
                  value={geoForm.geofence_message}
                  onChange={(e) => setGeoForm({ ...geoForm, geofence_message: e.target.value })}
                />
                <Button type="submit" variant="accent">
                  Enregistrer les paramètres
                </Button>
              </form>
            </Card>
          </div>
        )}
      </div>
    </main>
  );
}
