import React, { useEffect } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface CameraScannerProps {
  onScanSuccess: (decodedText: string) => void;
}

export default function CameraScanner({ onScanSuccess }: CameraScannerProps) {
  useEffect(() => {
    let isSubscribed = true;
    const scannerId = "reader-camera-container";

    // 1. Bersihkan elemen DOM fisik sebelum memuat kamera baru
    const container = document.getElementById(scannerId);
    if (container) {
      container.innerHTML = "";
    }

    const html5QrCode = new Html5Qrcode(scannerId);

    // 2. Konfigurasi khusus pembacaan Barcode Garis Buku (EAN-13 / ISBN)
    const config = {
      fps: 15,
      qrbox: { width: 280, height: 130 },
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,    // Format ISBN Buku Fisik (contoh: 978602...)
        Html5QrcodeSupportedFormats.CODE_128,  // Format Barcode Perpustakaan
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.QR_CODE
      ]
    };

    // 3. Jalankan kamera
    html5QrCode.start(
      { facingMode: "environment" },
      config,
      (decodedText) => {
        if (isSubscribed) {
          isSubscribed = false;
          console.log("✓ Barcode Terdeteksi:", decodedText);
          onScanSuccess(decodedText);

          // Matikan kamera setelah berhasil
          html5QrCode.stop().then(() => html5QrCode.clear()).catch(console.error);
        }
      },
      () => {} // Abaikan log scan gagal per-frame
    ).then(() => {
      // Mencegah ganda: Jika komponen di-unmount saat kamera baru mau nyala, matikan segera
      if (!isSubscribed) {
        html5QrCode.stop().then(() => html5QrCode.clear()).catch(console.error);
      }
    }).catch((err) => {
      console.error("Gagal membuka kamera:", err);
    });

    // 4. Cleanup saat modal ditutup
    return () => {
      isSubscribed = false;
      if (html5QrCode.isScanning) {
        html5QrCode.stop().then(() => html5QrCode.clear()).catch(console.error);
      }
    };
  }, []);

  return (
    <div className="w-full overflow-hidden rounded-2xl border-2 border-amber-400 bg-slate-950 relative">
      <div id="reader-camera-container" className="w-full min-h-[250px]"></div>
      <div className="p-2 bg-slate-900 text-center border-t border-slate-800">
        <p className="text-[11px] text-amber-400 font-medium">
          Arahkan barcode garis (ISBN) tepat ke dalam kotak
        </p>
      </div>
    </div>
  );
}