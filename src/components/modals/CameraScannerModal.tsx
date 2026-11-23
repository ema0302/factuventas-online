import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Camera } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { parseScaleBarcode } from '../../services/scaleParser';

export const CameraScannerModal: React.FC = () => {
  const { modals, closeModal, db, addToCart, showToast } = useApp();
  const isOpen = Boolean(modals.cameraScanner?.isOpen);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    let html5QrCode: Html5Qrcode | null = null;

    if (isOpen) {
      const qrRegionId = 'camera-qr-reader';
      html5QrCode = new Html5Qrcode(qrRegionId);
      scannerRef.current = html5QrCode;

      const config = { fps: 10, qrbox: { width: 250, height: 250 } };

      html5QrCode
        .start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            // Código escaneado con éxito
            const raw = decodedText.trim();

            // 1. Balanza
            const scaleRes = parseScaleBarcode(raw, db.products, db.settings.scaleMode);
            if (scaleRes.matched && scaleRes.product && scaleRes.qty) {
              addToCart(scaleRes.product, scaleRes.qty);
              showToast(`Escaneado: ${scaleRes.qty} Kg de ${scaleRes.product.name}`, 'success');
              closeModal('cameraScanner');
              return;
            }

            // 2. Producto normal
            const exact = db.products.find(p => p.code === raw);
            if (exact) {
              addToCart(exact, 1);
              showToast(`Escaneado: ${exact.name}`, 'success');
              closeModal('cameraScanner');
              return;
            }

            showToast(`Código escaneado: ${raw} (No encontrado en catálogo)`, 'warning');
          },
          () => {
            // Frame sin lectura
          }
        )
        .catch(err => {
          console.warn('Error al iniciar cámara:', err);
        });
    }

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {}).finally(() => {
          scannerRef.current?.clear();
        });
      }
    };
  }, [isOpen, db.products, db.settings.scaleMode, addToCart, closeModal, showToast]);

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('cameraScanner')}
      title="Escanear con Cámara Web / Móvil"
      icon={<Camera className="w-5 h-5 text-emerald-500" />}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-center">
        <p className="text-xs text-slate-400">
          Apunta la cámara hacia el código de barras o código QR del producto.
        </p>

        <div className="overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-black min-h-[260px] flex items-center justify-center">
          <div id="camera-qr-reader" className="w-full"></div>
        </div>

        <button
          onClick={() => closeModal('cameraScanner')}
          className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl"
        >
          Cerrar Cámara
        </button>
      </div>
    </ModalWrapper>
  );
};
