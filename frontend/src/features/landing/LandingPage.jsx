import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, QrCode, Share2, Sparkles, Wallet } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";

const CATEGORIES = [
  "Cafés",
  "Barbershops",
  "Beauty Salons",
  "Restaurants",
  "Clothing Stores",
  "Supermarkets",
  "Lavage Auto",
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717]">
      {/* Navbar */}
      <header className="border-b border-[#171717]/10 bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <img
            src="/images/onefidel-logo-full.jpg"
            alt="OneFidel"
            className="h-9 w-auto object-contain"
          />
          <Link to="/login">
            <Button variant="primary">Espace Pro</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-[#F7F7FA] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <Badge variant="purple">Offre de lancement — 300 DH Done-For-You</Badge>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#171717] sm:text-5xl">
            Remplacez les cartes papier par une carte{" "}
            <span className="text-[#5B3DF5]">Google Wallet</span> en 30 minutes
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#171717]/70">
            OneFidel aide les commerces locaux au Maroc à fidéliser leurs clients via un simple
            QR Code sur table — sans application mobile à télécharger.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://wa.me/212600000000?text=Bonjour%20OneFidel%2C%20je%20souhaite%20lancer%20ma%20carte%20de%20fid%C3%A9lit%C3%A9%20(300%20DH)"
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="accent">
                Démarrer sur WhatsApp (300 DH)
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
            <Link to="/login">
              <Button variant="outline">Connexion Commerçant / Caissier</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B3DF5]/10 text-[#5B3DF5]">
              <QrCode className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">100% QR Code, Zéro App</h2>
            <p className="mt-1.5 text-sm text-[#171717]/65">
              Un Stand QR sur votre comptoir pour inscrire vos clients en 20 secondes et ajouter
              leur carte directement dans Google Wallet.
            </p>
          </Card>

          <Card>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#19C37D]/15 text-[#19C37D]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Points ou Tampons</h2>
            <p className="mt-1.5 text-sm text-[#171717]/65">
              Choisissez le mode adapté à votre commerce : tampons (5 à 10) pour cafés/coiffeurs,
              ou points en DH avec réductions pour restaurants/boutiques.
            </p>
          </Card>

          <Card>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B3DF5]/10 text-[#5B3DF5]">
              <Share2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Avis Google & Parrainage</h2>
            <p className="mt-1.5 text-sm text-[#171717]/65">
              Boostez vos avis Google Maps et transformez vos clients fidèles en ambassadeurs via
              le parrainage WhatsApp anti-fraude.
            </p>
          </Card>
        </div>

        {/* Categories */}
        <div className="mt-12 rounded-2xl bg-[#F7F7FA] p-6 text-center">
          <p className="text-sm font-bold text-[#171717]">Conçu pour les commerces locaux</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {CATEGORIES.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#171717]/10 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#171717]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#19C37D]" />
                {cat}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#171717]/10 py-6 text-center text-xs text-[#171717]/55">
        OneFidel — Plateforme SaaS de fidélité digitale (onefidel.com)
      </footer>
    </div>
  );
}
