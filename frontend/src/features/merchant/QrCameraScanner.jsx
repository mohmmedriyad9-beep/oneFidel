import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Button } from "../../components/ui/Button";

const SCANNER_ID = "onefidel-qr-camera-reader";

async function stopAndClear(scanner) {
  if (!scanner) return;

  try {
    if (scanner.isScanning) await scanner.stop();
  } catch {
    // The camera may already have stopped after a successful read.
  }

  try {
    scanner.clear();
  } catch {
    // The scanner host may already have been removed during navigation.
  }
}

function cameraErrorMessage(error) {
  const message = String(error || "");
  if (/NotAllowedError|Permission|denied/i.test(message)) {
    return "L’accès à la caméra est refusé. Autorisez la caméra dans les paramètres du navigateur, puis réessayez.";
  }
  if (/NotFoundError|DevicesNotFound|no camera/i.test(message)) {
    return "Aucune caméra n’a été détectée sur cet appareil.";
  }
  return "Impossible d’ouvrir la caméra. Vérifiez qu’elle est disponible et réessayez.";
}

export function QrCameraScanner({ onScan, onClose }) {
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState("");
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    let disposed = false;
    let started = false;
    const scanner = new Html5Qrcode(SCANNER_ID, {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    });

    async function startCamera() {
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (width, height) => {
              const size = Math.floor(Math.min(width, height) * 0.72);
              return { width: size, height: size };
            },
            aspectRatio: 1.3333333,
          },
          async (decodedText) => {
            if (disposed) return;
            disposed = true;
            await stopAndClear(scanner);
            started = false;
            onScanRef.current(decodedText);
          },
          () => {}
        );
        started = true;

        if (disposed) {
          await stopAndClear(scanner);
          return;
        }

        setStarting(false);
      } catch (cameraError) {
        if (disposed) {
          await stopAndClear(scanner);
          return;
        }
        setStarting(false);
        setError(cameraErrorMessage(cameraError));
        await stopAndClear(scanner);
      }
    }

    // Defer the permission request one microtask so React StrictMode's
    // development-only setup/cleanup cycle does not start a camera twice.
    Promise.resolve().then(() => {
      if (!disposed) startCamera();
    });

    return () => {
      disposed = true;
      if (started) stopAndClear(scanner);
    };
  }, []);

  return (
    <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#171717]/10 bg-[#F7F7FA] p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-[#171717]">
          {starting ? "Ouverture de la caméra…" : error ? "Caméra indisponible" : "Placez le QR dans le cadre"}
        </p>
        <Button type="button" variant="outline" onClick={onClose}>
          Fermer
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-white px-3 py-2 text-xs text-[#171717]/75">
          {error}
        </p>
      ) : (
        <div id={SCANNER_ID} className="min-h-48 w-full overflow-hidden rounded-xl bg-[#171717]" />
      )}
    </div>
  );
}
