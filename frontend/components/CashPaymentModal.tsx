// frontend/src/components/CashPaymentModal.tsx

import React, { useState, useEffect } from 'react';
import { XCircleIcon } from './icons/XCircleIcon';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  totalAmount: number;
}

const CashPaymentModal: React.FC<Props> = ({ isOpen, onClose, onConfirm, totalAmount }) => {
  const [amountPaid, setAmountPaid] = useState('');
  const [change, setChange] = useState<number | null>(null);
  const [paymentStep, setPaymentStep] = useState<'enterAmount' | 'showChange'>('enterAmount');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAmountPaid('');
      setChange(null);
      setPaymentStep('enterAmount');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCalculateChange = () => {
    const paid = parseFloat(amountPaid);
    if (isNaN(paid) || paid < totalAmount) {
      setError('El monto pagado debe ser mayor o igual al total.');
      return;
    }
    setError('');
    setChange(paid - totalAmount);
    setPaymentStep('showChange');
  };

  const handleFinalConfirm = () => {
    onConfirm();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-card rounded-xl shadow-2xl p-8 w-full max-w-md m-4 border border-border">
        {paymentStep === 'showChange' && change !== null ? (
          <div>
            <h2 className="text-2xl font-bold text-card-foreground text-center mb-4">Pago Realizado</h2>
            <div className="space-y-4 text-center">
                <div className="bg-muted p-3 rounded-lg">
                    <p className="text-sm text-muted-foreground">Total de la Venta</p>
                    <p className="text-2xl font-bold text-card-foreground">${totalAmount.toLocaleString('es-CO')}</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                    <p className="text-sm text-muted-foreground">Cantidad Pagada</p>
                    <p className="text-2xl font-bold text-card-foreground">${parseFloat(amountPaid).toLocaleString('es-CO')}</p>
                </div>
                 <div className="bg-primary/10 p-4 rounded-lg border border-primary">
                    <p className="text-lg font-semibold text-primary">Cambio a devolver</p>
                    <p className="text-5xl font-bold text-primary">${change.toLocaleString('es-CO')}</p>
                </div>
            </div>
            <button 
              onClick={handleFinalConfirm}
              className="mt-8 w-full p-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors"
            >
              Aceptar
            </button>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-card-foreground">Pago en Efectivo</h2>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                <XCircleIcon className="w-6 h-6" />
              </button>
            </div>
            <div className="text-center mb-6">
                <p className="text-muted-foreground">Total a pagar</p>
                <p className="text-5xl font-bold text-primary">${totalAmount.toLocaleString('es-CO')}</p>
            </div>
            <div>
              <label htmlFor="amountPaid" className="block text-sm font-medium text-muted-foreground mb-2">
                Ingrese el monto pagado por el cliente
              </label>
              {/* --- INPUT CORREGIDO: Colores directos --- */}
              <input
                id="amountPaid"
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="Ej: 50000"
                className="w-full p-4 bg-neutral-800 text-white text-2xl text-center font-bold rounded-lg focus:ring-2 focus:ring-primary outline-none"
                autoFocus
              />
              {error && <p className="text-red-500 text-sm mt-2 text-center">{error}</p>}
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4">
              <button 
                onClick={onClose}
                className="p-3 bg-muted text-muted-foreground font-bold rounded-lg hover:bg-muted/80 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleCalculateChange}
                className="p-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors"
              >
                Aceptar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CashPaymentModal;