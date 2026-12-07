import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Bell, Clock, Copy, Gift, LogOut, QrCode, Settings, Share2, Trash2, Users } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

const TABS = [
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "customers", label: "Clients", icon: Users },
  { id: "program", label: "Programme & Récompenses", icon: Gift },
  { id: "staff", label: "Caissiers", icon: Settings },
  { id: "notifications", label: "Notifications", icon: Bell },
];

export function MerchantDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("analytics");

  const [analytics, setAnalytics] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [program, setProgram] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [logs, setLogs] = useState([]);

  // Forms
  const [staffForm, setStaffForm] = useState({ name: "" });
  const [staffActivationUrl, setStaffActivationUrl] = useState("");
  const [hoursForm, setHoursForm] = useState({
    work_start_time: user?.merchant?.work_start_time || "",
    work_end_time: user?.merchant?.work_end_time || "",
  });
  const [rewardForm, setRewardForm] = useState({ title: "", points_required: "", discount_dh: "" });
  const [broadcastBody, setBroadcastBody] = useState("");
  const [geoForm, setGeoForm] = useState({
    latitude: "",
    longitude: "",
    geofence_message: "",
    google_review_url: "",
  });

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadAnalytics();
    loadProgramAndRewards();
    loadStaff();
    loadLogs();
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

  async function loadProgramAndRewards() {
    const [progRes, rewRes] = await Promise.all([
      api.get("/merchant/loyalty-program"),
      api.get("/merchant/rewards"),
    ]);
    setProgram(progRes.data.data);
    setRewards(rewRes.data.data || []);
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

  async function handleCreateReward(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      await api.post("/merchant/rewards", {
        title: rewardForm.title,
        points_required: Number(rewardForm.points_required),
        discount_dh: rewardForm.discount_dh ? Number(rewardForm.discount_dh) : null,
      });
      setRewardForm({ title: "", points_required: "", discount_dh: "" });
      loadProgramAndRewards();
      setNotice("Récompense ajoutée.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'ajout.");
    }
  }

  async function handleDeleteReward(id) {
    await api.delete(`/merchant/rewards/${id}`);
    loadProgramAndRewards();
  }

  async function handleCreateStaff(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    setStaffActivationUrl("");
    try {
      const res = await api.post("/merchant/staff", { name: staffForm.name });
      setStaffForm({ name: "" });
      const url = res.data.data?.activation_url || "";
      if (url) setStaffActivationUrl(url);
      loadStaff();
      setNotice("Caissier créé ! Envoyez-lui le lien d'activation.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la création du caissier.");
    }
  }

  async function handleSaveWorkingHours(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      await api.put("/merchant/working-hours", {
        work_start_time: hoursForm.work_start_time || null,
        work_end_time: hoursForm.work_end_time || null,
      });
      setNotice("Horaires d'accès du scanner mis à jour.");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour des horaires.");
    }
  }

  async function handleToggleStaff(member) {
    await api.patch(`/merchant/staff/${member.id}`, { is_active: !member.is_active });
    loadStaff();
  }

  async function handleDeleteStaff(id) {
    await api.delete(`/merchant/staff/${id}`);
    loadStaff();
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

  async function handleGeoSave(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      await api.put("/merchant/notifications/settings", {
        latitude: geoForm.latitude ? Number(geoForm.latitude) : null,
        longitude: geoForm.longitude ? Number(geoForm.longitude) : null,
        geofence_message: geoForm.geofence_message || null,
        google_review_url: geoForm.google_review_url || null,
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

        {notice && (
          <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#19C37D]">
            {notice}
          </div>
        )}
        {error && (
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

            <Card>
              <h2 className="mb-4 text-base font-bold text-[#171717]">
                Paliers de Récompenses (POINTS)
              </h2>
              <form onSubmit={handleCreateReward} className="flex flex-col gap-3">
                <Input
                  label="Titre (ex: Réduction 20 DH)"
                  value={rewardForm.title}
                  onChange={(e) => setRewardForm({ ...rewardForm, title: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={1}
                    label="Points requis"
                    value={rewardForm.points_required}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, points_required: e.target.value })
                    }
                    required
                  />
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    label="Réduction (DH)"
                    value={rewardForm.discount_dh}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, discount_dh: e.target.value })
                    }
                  />
                </div>
                <Button type="submit" variant="accent">
                  Ajouter la récompense
                </Button>
              </form>

              <div className="mt-4 flex flex-col gap-2">
                {rewards.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl bg-[#F7F7FA] px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#171717]">{r.title}</p>
                      <p className="text-xs text-[#171717]/60">
                        {r.points_required} pts {r.discount_dh ? `• -${r.discount_dh} DH` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteReward(r.id)}
                      className="text-[#171717]/50 hover:text-[#171717] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 4: STAFF */}
        {activeTab === "staff" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Card>
                <h2 className="mb-4 text-base font-bold text-[#171717]">Ajouter un Caissier</h2>
                <form onSubmit={handleCreateStaff} className="flex flex-col gap-3">
                  <Input
                    label="Nom complet *"
                    placeholder="Ex: Youssef Caissier"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ name: e.target.value })}
                    required
                  />
                  <Button type="submit" variant="primary" className="mt-1">
                    Générer le lien d'activation
                  </Button>
                </form>

                {staffActivationUrl && (
                  <div className="mt-4 rounded-xl border border-[#19C37D]/30 bg-[#19C37D]/10 p-3.5 text-xs">
                    <p className="font-bold text-[#171717]">
                      Lien d'activation pour le caissier :
                    </p>
                    <p className="mt-1 break-all font-semibold text-[#5B3DF5]">
                      {staffActivationUrl}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => navigator.clipboard.writeText(staffActivationUrl)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copier
                      </Button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Bonjour ! Voici votre lien pour activer votre accès Scanner OneFidel : ${staffActivationUrl}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button variant="accent">
                          <Share2 className="h-3.5 w-3.5" />
                          WhatsApp
                        </Button>
                      </a>
                    </div>
                  </div>
                )}
              </Card>

              <Card>
                <div className="mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#5B3DF5]" />
                  <h2 className="text-base font-bold text-[#171717]">
                    Horaires d'ouverture (Scanner Caissiers)
                  </h2>
                </div>
                <p className="mb-3 text-xs text-[#171717]/60">
                  En dehors de ces horaires, l'accès scanner des caissiers est bloqué automatiquement.
                </p>
                <form onSubmit={handleSaveWorkingHours} className="flex flex-col gap-3">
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
                  <div className="flex gap-2">
                    <Button type="submit" variant="primary" className="flex-1">
                      Enregistrer
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setHoursForm({ work_start_time: "", work_end_time: "" });
                        api.put("/merchant/working-hours", {
                          work_start_time: null,
                          work_end_time: null,
                        });
                        setNotice("Restriction horaire désactivée (24h/24).");
                      }}
                    >
                      24h/24
                    </Button>
                  </div>
                </form>
              </Card>
            </div>

            <Card>
              <h2 className="mb-4 text-base font-bold text-[#171717]">Équipe Caissiers</h2>
              <div className="flex flex-col gap-2.5">
                {staffList.map((member) => (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F7FA] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#171717]">{member.name}</p>
                      <p className="text-xs text-[#171717]/60">
                        {member.phone || "En attente d'activation OTP"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {member.activation_url && (
                        <Button
                          variant="secondary"
                          onClick={() => navigator.clipboard.writeText(member.activation_url)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Lien
                        </Button>
                      )}
                      <Button variant="outline" onClick={() => handleToggleStaff(member)}>
                        {member.is_active ? "Actif" : "Désactivé"}
                      </Button>
                      <button
                        onClick={() => handleDeleteStaff(member.id)}
                        className="text-[#171717]/50 hover:text-[#171717] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {staffList.length === 0 && (
                  <p className="text-xs text-[#171717]/50">Aucun caissier enregistré.</p>
                )}
              </div>
            </Card>
          </div>
        )}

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
                Géolocalisation & Avis Google
              </h2>
              <form onSubmit={handleGeoSave} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Latitude"
                    placeholder="33.5731"
                    value={geoForm.latitude}
                    onChange={(e) => setGeoForm({ ...geoForm, latitude: e.target.value })}
                  />
                  <Input
                    label="Longitude"
                    placeholder="-7.5898"
                    value={geoForm.longitude}
                    onChange={(e) => setGeoForm({ ...geoForm, longitude: e.target.value })}
                  />
                </div>
                <Input
                  label="Message de proximité"
                  placeholder="Vous êtes près de notre boutique !"
                  value={geoForm.geofence_message}
                  onChange={(e) => setGeoForm({ ...geoForm, geofence_message: e.target.value })}
                />
                <Input
                  label="Lien Google Review"
                  placeholder="https://g.page/..."
                  value={geoForm.google_review_url}
                  onChange={(e) => setGeoForm({ ...geoForm, google_review_url: e.target.value })}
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
