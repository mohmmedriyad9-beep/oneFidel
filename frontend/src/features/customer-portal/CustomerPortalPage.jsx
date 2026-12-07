import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Copy, ExternalLink, Gift, QrCode, Share2, Star, Wallet } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { api } from "../../lib/api";

export function CustomerPortalPage() {
  const { passToken } = useParams();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/passes/${passToken}`),
      api.get(`/passes/${passToken}/wallet-link`),
    ])
      .then(([passRes, walletRes]) => {
        setData(passRes.data);
        setWallet(walletRes.data.wallet);
      })
      .catch(() => {
        setError("Carte de fidélité introuvable ou expirée.");
      })
      .finally(() => setLoading(false));
  }, [passToken]);

  function handleCopyReferral() {
    if (!data?.pass?.referral_link) return;
    navigator.clipboard.writeText(data.pass.referral_link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-4">
        <p className="text-sm font-semibold text-[#171717]/70">Chargement de votre carte...</p>
      </main>
    );
  }

  if (error || !data) {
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

  const { pass, customer, merchant, loyalty_program: program, rewards } = data;
  const tamponsTarget = program.tampons_target || 8;

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-4 py-8">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <img
            src="/images/onefidel-logo-full.jpg"
            alt="OneFidel"
            className="h-7 w-auto object-contain"
          />
          <Badge variant="green">Carte Active</Badge>
        </div>

        {/* Loyalty Pass Card */}
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-[#5B3DF5]">{merchant.name}</p>
              <h1 className="mt-0.5 text-xl font-bold text-[#171717]">
                {customer.full_name}
              </h1>
            </div>
            <Badge variant="purple">{program.mode}</Badge>
          </div>

          {program.mode === "TAMPONS" ? (
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#171717]/70">
                <span>Progression</span>
                <span>
                  {pass.stamps_count} / {tamponsTarget} tampons
                </span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {Array.from({ length: tamponsTarget }).map((_, idx) => {
                  const filled = idx < pass.stamps_count;
                  return (
                    <div
                      key={idx}
                      className={`flex h-12 items-center justify-center rounded-xl border text-xs font-bold ${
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
              <p className="mt-3 text-xs font-semibold text-[#171717]/70">
                Récompense finale :{" "}
                <span className="text-[#5B3DF5]">
                  {program.tampon_reward_label || "Récompense gratuite"}
                </span>
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-[#F7F7FA] p-4 text-center">
              <p className="text-xs font-semibold text-[#171717]/60">Solde actuel</p>
              <p className="mt-1 text-3xl font-bold text-[#5B3DF5]">
                {pass.points_balance} <span className="text-base">pts</span>
              </p>
              {rewards?.length > 0 && (
                <div className="mt-3 flex flex-col gap-1.5 text-left">
                  {rewards.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl bg-[#FFFFFF] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#171717]">{r.title}</span>
                      <Badge variant={pass.points_balance >= r.points_required ? "green" : "neutral"}>
                        {r.points_required} pts
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pass Code for Merchant Scanner */}
          <div className="mt-5 flex items-center justify-between rounded-xl border border-dashed border-[#171717]/20 bg-[#F7F7FA] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <QrCode className="h-5 w-5 text-[#5B3DF5]" />
              <div>
                <p className="text-[11px] font-semibold text-[#171717]/60">
                  Code à présenter en caisse
                </p>
                <p className="text-sm font-bold tracking-wider text-[#171717]">
                  {pass.pass_code}
                </p>
              </div>
            </div>
          </div>

          {/* Add to Google Wallet */}
          {wallet && (
            <div className="mt-4">
              <a
                href={wallet.save_url}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                <Button variant="primary" className="w-full">
                  <Wallet className="h-4 w-4" />
                  Ajouter à Google Wallet {wallet.is_demo ? "(Démo)" : ""}
                </Button>
              </a>
              {wallet.is_demo && (
                <p className="mt-1.5 text-center text-[11px] text-[#171717]/55">
                  {wallet.note}
                </p>
              )}
            </div>
          )}
        </Card>

        {/* Action 1: Google Review */}
        {merchant.google_review_url && (
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F7FA] text-[#5B3DF5]">
                  <Star className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#171717]">Avis Google</h2>
                  <p className="text-xs text-[#171717]/60">
                    Soutenez {merchant.name} en 10 secondes
                  </p>
                </div>
              </div>
              <a href={merchant.google_review_url} target="_blank" rel="noreferrer">
                <Button variant="outline">
                  Noter <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>
          </Card>
        )}

        {/* Action 2: Parrainage / WhatsApp */}
        {pass.referral_link && (
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#19C37D]/15 text-[#19C37D]">
                <Gift className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2 className="text-sm font-bold text-[#171717]">
                  Parrainez vos amis
                </h2>
                <p className="mt-0.5 text-xs text-[#171717]/65">
                  Gagnez{" "}
                  <strong className="text-[#5B3DF5]">
                    +{program.referral_sponsor_reward}{" "}
                    {program.mode === "POINTS" ? "pts" : "tampon(s)"}
                  </strong>{" "}
                  dès leur 1er achat !
                </p>

                <div className="mt-3 flex gap-2">
                  <a
                    href={pass.whatsapp_share_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1"
                  >
                    <Button variant="accent" className="w-full">
                      <Share2 className="h-4 w-4" />
                      WhatsApp
                    </Button>
                  </a>
                  <Button variant="secondary" onClick={handleCopyReferral}>
                    {copied ? <Check className="h-4 w-4 text-[#19C37D]" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </main>
  );
}
