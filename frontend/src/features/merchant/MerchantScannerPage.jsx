import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Camera, Check, Gift, LogOut, QrCode, Sparkles } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";
import { QrCameraScanner } from "./QrCameraScanner";

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function MerchantScannerPage() {
  const { user, logout } = useAuth();

  const [passCode, setPassCode] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [passState, setPassState] = useState(null);
  const [amountDh, setAmountDh] = useState("");
  const [pointsToUse, setPointsToUse] = useState("0");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function lookupPassCode(code) {
    setError("");
    setFeedback("");
    setLoading(true);

    try {
      const res = await api.post("/merchant/scan/lookup", {
        pass_code: code.trim().toUpperCase(),
      });
      setAmountDh("");
      setPointsToUse("0");
      setPassState(res.data);
    } catch (err) {
      setPassState(null);
      setError(err.response?.data?.message || "Carte introuvable pour ce commerçant.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLookup(e) {
    e.preventDefault();
    setCameraOpen(false);
    await lookupPassCode(passCode);
  }

  function handleCameraScan(code) {
    const scannedCode = code.trim().toUpperCase();
    setPassCode(scannedCode);
    setCameraOpen(false);
    lookupPassCode(scannedCode);
  }

  async function handleCredit(e) {
    if (e) e.preventDefault();
    if (!passState) return;

    setError("");
    setFeedback("");
    if (passState.mode === "POINTS" && Number(pointsToUse || 0) > maxRedeemablePoints) {
      setError(`Le maximum utilisable pour cet achat est de ${maxRedeemablePoints} points.`);
      return;
    }
    setLoading(true);

    try {
      const payload = {
        pass_code: passState.pass_code,
        idempotency_key: makeIdempotencyKey(),
      };
      if (passState.mode === "POINTS") {
        payload.amount_dh = Number(amountDh);
        payload.points_to_use = Number(pointsToUse || 0);
      }

      const res = await api.post("/merchant/scan/credit", payload);
      setPassState(res.data);
      setAmountDh("");
      setPointsToUse("0");
      const checkoutMessage = passState.mode === "POINTS"
        ? `Achat validé. Réduction : ${Number(res.data.discount_dh || 0).toFixed(2)} DH ; ${res.data.points_earned || 0} point(s) crédité(s).`
        : "Carte créditée avec succès.";
      setFeedback(
        res.data.referral_rewarded
          ? `${checkoutMessage} Bonus parrainage (A → B) débloqué automatiquement.`
          : checkoutMessage
      );
    } catch (err) {
      const firstError = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstError || err.response?.data?.message || "Erreur lors du crédit.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeem() {
    if (!passState) return;

    setError("");
    setFeedback("");
    setLoading(true);

    try {
      const res = await api.post("/merchant/scan/redeem", {
        pass_code: passState.pass_code,
        idempotency_key: makeIdempotencyKey(),
      });
      setPassState(res.data);
      setFeedback(
        passState.mode === "TAMPONS"
          ? "Récompense gratuite validée ! Nouveau cycle démarré (0 tampon)."
          : "Récompense échangée avec succès !"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de valider la récompense.");
    } finally {
      setLoading(false);
    }
  }

  const pointsPerDh = Math.max(1, Number(passState?.points_per_dh) || 10);
  const purchaseAmount = Number(amountDh) || 0;
  const maxRedeemablePoints = Math.min(
    Number(passState?.points_balance) || 0,
    Math.floor(purchaseAmount * pointsPerDh)
  );
  const pointsPreview = Math.min(Math.max(0, Number(pointsToUse) || 0), maxRedeemablePoints);
  const discountPreviewDh = Number((pointsPreview / pointsPerDh).toFixed(2));
  const netPurchasePreviewDh = Math.max(0, Number((purchaseAmount - discountPreviewDh).toFixed(2)));

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-4 py-6">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
        {/* Top Bar */}
        <Card className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <img
              src="/images/onefidel-icon.jpg"
              alt="OneFidel"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[#5B3DF5]">
                {user?.merchant?.name || "Scanner Caisse"}
              </p>
              <p className="text-sm font-bold text-[#171717]">{user?.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === "MERCHANT_OWNER" && (
              <Link to="/merchant">
                <Button variant="secondary">
                  <ArrowLeft className="h-4 w-4" />
                  Dashboard
                </Button>
              </Link>
            )}
            <Button variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        {/* Lookup Card */}
        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-5 w-5 text-[#5B3DF5]" />
            <h1 className="text-lg font-bold text-[#171717]">Scanner une carte client</h1>
          </div>
          <p className="mt-1 text-xs text-[#171717]/60">
            Scannez ou saisissez le code figurant sur la carte Google Wallet du client.
          </p>

          {cameraOpen ? (
            <QrCameraScanner
              onScan={handleCameraScan}
              onClose={() => setCameraOpen(false)}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError("");
                setCameraOpen(true);
              }}
              className="mt-4 w-full"
            >
              <Camera className="h-4 w-4" />
              Scanner avec la caméra
            </Button>
          )}

          <form onSubmit={handleLookup} className="mt-4 flex gap-2">
            <div className="flex-1">
              <Input
                id="pass_code"
                placeholder="Ex: OF-P-PROVPUNBYM"
                value={passCode}
                onChange={(e) => setPassCode(e.target.value.toUpperCase())}
                required
              />
            </div>
            <Button type="submit" variant="primary" loading={loading}>
              Rechercher
            </Button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-xs font-semibold text-[#171717]">
              {error}
            </div>
          )}

          {feedback && (
            <div className="mt-4 rounded-xl bg-[#19C37D]/15 px-4 py-3 text-xs font-semibold text-[#19C37D]">
              {feedback}
            </div>
          )}
        </Card>

        {/* Pass Action Card */}
        {passState && (
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#171717]/60">Client</p>
                <h2 className="text-xl font-bold text-[#171717]">
                  {passState.customer_name}
                </h2>
                <p className="text-xs font-semibold text-[#5B3DF5]">{passState.pass_code}</p>
              </div>
              <Badge variant="purple">{passState.mode}</Badge>
            </div>

            {passState.mode === "TAMPONS" ? (
              <div className="mt-5">
                <div className="flex items-center justify-between text-sm font-bold text-[#171717]">
                  <span>Tampons actuels</span>
                  <span className="text-[#5B3DF5]">
                    {passState.stamps_count} / {passState.tampons_target}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {Array.from({ length: passState.tampons_target || 8 }).map((_, idx) => {
                    const filled = idx < passState.stamps_count;
                    return (
                      <div
                        key={idx}
                        className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold ${
                          filled
                            ? "border-[#19C37D] bg-[#19C37D] text-[#FFFFFF]"
                            : "border-[#171717]/10 bg-[#F7F7FA] text-[#171717]/40"
                        }`}
                      >
                        {filled ? <Check className="h-4 w-4" /> : idx + 1}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5">
                  {passState.can_redeem_free_reward ? (
                    <Button
                      variant="accent"
                      loading={loading}
                      onClick={() => handleRedeem(null)}
                      className="w-full"
                    >
                      <Gift className="h-4 w-4" />
                      Redeem Free Reward ({passState.tampon_reward_label || "Gratuit"})
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      loading={loading}
                      onClick={() => handleCredit()}
                      className="w-full"
                    >
                      <Sparkles className="h-4 w-4" />
                      Ajouter +1 Tampon
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-5">
                <div className="rounded-2xl bg-[#F7F7FA] p-4 text-center">
                  <p className="text-xs font-semibold text-[#171717]/60">Solde Points</p>
                  <p className="mt-1 text-3xl font-bold text-[#5B3DF5]">
                    {passState.points_balance} pts
                  </p>
                  <p className="mt-1 text-xs text-[#171717]/60">
                    Valeur disponible : {(passState.points_balance / pointsPerDh).toFixed(2)} DH
                  </p>
                </div>

                <form onSubmit={handleCredit} className="flex flex-col gap-3">
                  <Input
                    id="amount_dh"
                    type="number"
                    step="0.01"
                    min="0.01"
                    label="Montant de l’achat avant réduction (DH)"
                    placeholder="Ex: 50"
                    value={amountDh}
                    onChange={(e) => setAmountDh(e.target.value)}
                    required
                  />
                  <Input
                    id="points_to_use"
                    type="number"
                    min="0"
                    max={maxRedeemablePoints}
                    step="1"
                    label="Points à utiliser (facultatif)"
                    value={pointsToUse}
                    onChange={(e) => setPointsToUse(e.target.value)}
                  />
                  <p className="rounded-xl bg-[#F7F7FA] px-3 py-2 text-xs text-[#171717]/70">
                    Réduction : {discountPreviewDh.toFixed(2)} DH · À payer : {netPurchasePreviewDh.toFixed(2)} DH
                    <br />
                    Le crédit des nouveaux points se calcule sur le montant restant après réduction.
                  </p>
                  <Button type="submit" variant="primary" loading={loading} className="w-full">
                    Valider l’achat
                  </Button>
                </form>


              </div>
            )}
          </Card>
        )}
      </div>
    </main>
  );
}
