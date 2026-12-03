export function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7FA] p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#171717]/10 bg-[#FFFFFF] p-8 text-center">
        <img
          src="/images/onefidel-logo-full.jpg"
          alt="OneFidel"
          className="mx-auto h-10 w-auto object-contain"
        />
        <span className="mt-5 inline-block rounded-full bg-[#19C37D]/15 px-3 py-1 text-xs font-semibold text-[#19C37D]">
          Environnement prêt — React + Laravel + MySQL
        </span>
        <p className="mt-3 text-sm text-[#171717]/70">
          Le socle technique OneFidel est configuré. Prêt à recevoir les pages une par une.
        </p>
      </div>
    </main>
  );
}

export default App;
