// frontend/src/components/PaymentMethodModal.tsx

import React from 'react';
// --- LÍNEAS CORREGIDAS ---
import { BanknoteIcon } from './icons/BanknoteIcon';
import { QrCodeIcon } from './icons/QrCodeIcon';
import { XCircleIcon } from './icons/XCircleIcon';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectMethod: (method: 'transfer' | 'cash') => void;
  totalAmount: number;
}

const PaymentMethodModal: React.FC<Props> = ({ isOpen, onClose, onSelectMethod, totalAmount }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-card rounded-xl shadow-2xl p-8 w-full max-w-md m-4 border border-border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-card-foreground">Realizar Pago</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XCircleIcon className="w-6 h-6" />
          </button>
        </div>
        
        <div className="text-center mb-8">
            <p className="text-muted-foreground">Total a pagar</p>
            <p className="text-5xl font-bold text-primary">${totalAmount.toLocaleString('es-CO')}</p>
        </div>

        <h3 className="text-lg font-semibold text-center mb-4 text-card-foreground">Selecciona un método de pago</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => onSelectMethod('transfer')}
            className="flex flex-col items-center justify-center p-6 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
          >
            <QrCodeIcon className="w-12 h-12 mb-2 text-primary" />
            <span className="font-bold text-lg text-card-foreground">Transferencia</span>
          </button>
          <button
            onClick={() => onSelectMethod('cash')}
            className="flex flex-col items-center justify-center p-6 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
          >
            <BanknoteIcon className="w-12 h-12 mb-2 text-primary" />
            <span className="font-bold text-lg text-card-foreground">Efectivo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodModal;