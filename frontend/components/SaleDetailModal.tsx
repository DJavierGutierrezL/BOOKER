// frontend/src/components/SaleDetailModal.tsx

import React from 'react';
import Modal from './Modal';
import { HistoryIcon } from './icons/HistoryIcon'; // O el ícono que prefieras

// Definimos los tipos que esperamos recibir
// Coinciden con la estructura que definimos en Dashboard.tsx y saleRoutes.js
interface SaleItem {
    name: string; // El nombre del item (ej: "Corte de Cabello", "Cera Moldeadora")
    quantity: number;
    unitPrice: number;
    type: 'PRODUCT' | 'SERVICE';
}

interface Sale {
    id: number;
    completedAt: string; // ISO String
    items: SaleItem[];
    totalAmount: number;
}

interface SaleDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    sale: Sale | null;
}

const SaleDetailModal: React.FC<SaleDetailModalProps> = ({ isOpen, onClose, sale }) => {
    
    const formatCurrency = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);

    if (!sale) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Detalle de Venta #${sale.id}`}>
            <div className="space-y-4">
                <div>
                    <p className="text-sm text-muted-foreground">Fecha de Venta</p>
                    <p className="font-semibold">{new Date(sale.completedAt).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}</p>
                </div>
                
                <div className="border-t border-border pt-4">
                    <h4 className="text-lg font-semibold mb-2 text-card-foreground">Items Vendidos</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {sale.items.map((item, index) => (
                            <div key={index} className="flex justify-between items-center bg-muted p-3 rounded-lg">
                                <div>
                                    <p className="font-semibold">{item.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {item.quantity} {item.quantity > 1 ? 'unidades' : 'unidad'} x {formatCurrency(item.unitPrice)}
                                    </p>
                                </div>
                                <p className="font-bold text-card-foreground">{formatCurrency(item.unitPrice * item.quantity)}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border-t border-border pt-4 mt-4 flex justify-between items-center">
                    <span className="text-xl font-bold text-primary">TOTAL VENTA:</span>
                    <span className="text-2xl font-bold text-primary">{formatCurrency(sale.totalAmount)}</span>
                </div>

                <div className="flex justify-end pt-4">
                    <button 
                        type="button" 
                        onClick={onClose} 
                        className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default SaleDetailModal;