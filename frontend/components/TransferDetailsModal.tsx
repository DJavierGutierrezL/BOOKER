// frontend/src/components/TransferDetailsModal.tsx

import React from 'react';
// --- LÍNEA CORREGIDA ---
import { XCircleIcon } from './icons/XCircleIcon';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const TransferDetailsModal: React.FC<Props> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-card rounded-xl shadow-2xl p-8 w-full max-w-md m-4 border border-border">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-card-foreground">Pago por Transferencia</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XCircleIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-6">
          {/* Reemplaza 'qr-placeholder.png' con la ruta a tu imagen QR real */}
          <img src="/qr-bancolombia.png" alt="Código QR para pago" className="w-52 h-52 rounded-lg bg-white p-2"/>

          <div className="text-center bg-muted p-4 rounded-lg w-full">
            <p className="text-sm text-muted-foreground">Cuenta de Ahorros Bancolombia</p>
            <p className="text-2xl font-mono font-bold text-card-foreground tracking-wider">123-456789-00</p>
            <p className="mt-1 text-muted-foreground">Titular: Javier Gutiérrez</p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4">
          <button 
            onClick={onClose}
            className="p-3 bg-muted text-muted-foreground font-bold rounded-lg hover:bg-muted/80 transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={onConfirm}
            className="p-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransferDetailsModal;