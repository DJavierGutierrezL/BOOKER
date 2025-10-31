// frontend/src/components/PointOfSalePage.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react'; // --- MODIFICACIÓN: Importamos useRef ---
import { PlusCircleIcon } from './icons/PlusCircleIcon';
import { SaveIcon } from './icons/SaveIcon';
import { XCircleIcon } from './icons/XCircleIcon';
import { CreditCardIcon } from './icons/CreditCardIcon';
import { TrashIcon } from './icons/TrashIcon';
import PaymentMethodModal from './PaymentMethodModal';
import TransferDetailsModal from './TransferDetailsModal';
import CashPaymentModal from './CashPaymentModal';
import { Product, Service, Barber, Client } from '../types';
import * as apiService from '../services/apiService'; // Importamos todo el servicio
import { OpenSale } from '../services/apiService';
import toast from 'react-hot-toast';
import SelectClientModal from './SelectClientModal'; // Importamos el modal de selección

type Item = (Product & { type: 'product' }) | (Service & { type: 'service' });

type ActiveSaleItem = {
    id: number; // ID del registro en la tabla SaleItem
    productId?: number;
    serviceId?: number;
    name: string;
    quantity: number;
    unitPrice: number;
    type: 'product' | 'service';
    barberId?: number; // Asegúrate de que este campo se maneje si es necesario
};

type ActiveSale = {
    id: number;
    clientName: string;
    items: ActiveSaleItem[];
    total: number;
};

// --- MODIFICACIÓN: Definimos el tipo de la prop pendingItem ---
type PendingItem = {
    clientId: number;
    clientName: string;
    services: { id: number; name: string; price: number }[];
    barberId?: number;
};

interface PointOfSalePageProps {
    pendingItem?: PendingItem | null; // <-- MODIFICACIÓN: Aceptamos null
    onClearPendingItem?: () => void;
    openSales: OpenSale[];
    setOpenSales: React.Dispatch<React.SetStateAction<OpenSale[]>>;
    clients: Client[];
    products: Product[];
    services: Service[];
    barbers: Barber[];
    onCreateSale: (data: { clientId?: number, barberId?: number }) => Promise<any | null>;
    onAddItemToSale: (saleId: number, data: { itemId: number, itemType: 'product' | 'service' }) => Promise<void>;
    onRemoveItemFromSale: (saleItemId: number) => Promise<void>; // <-- Prop de App.tsx
    onCancelSale: (saleId: number) => Promise<boolean>; // <-- Prop de App.tsx
    onSaleCompleted: (saleId: number) => void;
}

const PointOfSalePage: React.FC<PointOfSalePageProps> = ({
    pendingItem, onClearPendingItem,
    openSales, setOpenSales, clients, products, services, barbers,
    onCreateSale, onAddItemToSale,
    onRemoveItemFromSale, onCancelSale, // <-- Recibir props
    onSaleCompleted
}) => {
  const [activeSale, setActiveSale] = useState<ActiveSale | null>(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'transfer' | 'cash' | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false); // Estado para el modal

  // --- MODIFICACIÓN: Usamos una ref para evitar la doble ejecución del useEffect ---
  const processingPendingItem = useRef(false);

  const allItems: Item[] = useMemo(() => [
      ...products.map(p => ({...p, type: 'product' as const, price: Number(p.price)})),
      ...services.map(s => ({...s, type: 'service' as const, price: Number(s.price)}))
  ], [products, services]);

  // --- MODIFICACIÓN: useEffect para procesar Citas Pendientes (Corregido) ---
  useEffect(() => {
    // Si no hay item pendiente, o si ya lo estamos procesando, salimos.
    if (!pendingItem || processingPendingItem.current || !onClearPendingItem) {
        return;
    }

    // 1. Marcamos que estamos procesando
    processingPendingItem.current = true;
    
    // 2. Copiamos el item pendiente a una variable local
    const itemToProcess = { ...pendingItem };

    // 3. Limpiamos el item pendiente de App.tsx INMEDIATAMENTE
    // Esto evita que el StrictMode de React ejecute el efecto dos veces
    onClearPendingItem();

    const processPendingItem = async (item: PendingItem) => {
        toast.loading('Transfiriendo cita a una nueva venta...');
        
        // 4. Usamos la variable local 'itemToProcess'
        const newSaleObject = await onCreateSale({ 
            clientId: item.clientId,
            barberId: item.barberId
        });

        if (newSaleObject) {
            let currentSaleId = newSaleObject.id;
            for (const service of item.services) {
                await onAddItemToSale(currentSaleId, { itemId: service.id, itemType: 'service' });
            }
            
            // Refrescamos DESPUÉS de añadir todos los items para obtener el estado final
            const updatedSales = await apiService.getOpenSales();
            setOpenSales(updatedSales); // Actualizamos la lista de ventas abiertas
            
            const finalSaleData = updatedSales.find(s => s.id === currentSaleId);
            if (finalSaleData) { 
                handleSelectSale(finalSaleData); // Selecciona la venta actualizada en la UI
            } 
            toast.dismiss();
            toast.success('Cita transferida a venta exitosamente.');
        } else {
            toast.dismiss();
            toast.error('No se pudo crear la venta para esta cita.');
        }
        
        // 5. Marcamos que hemos terminado de procesar
        processingPendingItem.current = false;
    };

    // 6. Ejecutamos el procesamiento
    processPendingItem(itemToProcess);
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingItem, onClearPendingItem, onCreateSale, onAddItemToSale, setOpenSales]); 
  // --- FIN DE LA MODIFICACIÓN ---

  // --- handleAddItem DEFINITIVAMENTE CORREGIDO ---
  const handleAddItem = async (itemToAdd: Item) => {
    let saleToUpdate = activeSale;

    // Si NO hay venta activa, crea una nueva para Cliente General ANTES de añadir.
    if (!saleToUpdate) {
        toast.loading("Iniciando nueva venta...");
        const newSaleObject = await onCreateSale({}); // Llama a App.tsx -> Backend maneja Cliente General
        toast.dismiss();
        if (newSaleObject) {
            // Encuentra el nombre del cliente asociado a la nueva venta
             const client = clients.find(c => c.id === newSaleObject.clientId);
             const clientName = client ? `${client.firstName} ${client.lastName || ''}`.trim() : 'Cliente General';
             
             // Crea la estructura ActiveSale para la UI inmediatamente
             saleToUpdate = {
                 id: newSaleObject.id,
                 clientName: clientName,
                 items: [], // Comienza vacío, se actualizará después de añadir
                 total: 0 // Se actualizará después de añadir
             };
             // Selecciona la nueva venta en la UI para que el usuario la vea
             setActiveSale(saleToUpdate); 
             // App.tsx ya añadió esta venta a openSales, no es necesario recargar aquí.
        } else {
            toast.error("No se pudo iniciar la venta.");
            return; // Detiene si la creación falló
        }
    }

    // Ahora que SIEMPRE tenemos una saleToUpdate (existente o recién creada), añadimos el item
    await onAddItemToSale(saleToUpdate.id, { itemId: itemToAdd.id, itemType: itemToAdd.type });
    setProductSearchTerm('');
    // La actualización visual de activeSale con los nuevos items y total ocurrirá 
    // automáticamente gracias al useEffect que escucha los cambios en openSales.
  };

  const handleScanOrSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = productSearchTerm.trim().toLowerCase();
    if (!term) return;
    const foundItem = allItems.find(item => 
        item.name.toLowerCase().includes(term) ||
        ('barcode' in item && typeof (item as any).barcode === 'string' && (item as any).barcode === term) 
    );
    
    if (foundItem) {
        handleAddItem(foundItem);
    } else {
        toast.error(`Producto o servicio "${productSearchTerm}" no encontrado.`);
    }
  };

  // --- handleStartSaleForClient (Llamado desde el Modal) CORREGIDO ---
  const handleStartSaleForClient = async (clientId?: number) => {
    setIsClientModalOpen(false); // Cierra el modal primero
    const newSaleObject = await onCreateSale({ clientId }); // Llama a App.tsx que devuelve el objeto
    if (newSaleObject) {
        // Encuentra el nombre del cliente directamente
        const client = clients.find(c => c.id === newSaleObject.clientId);
        const clientName = client ? `${client.firstName} ${client.lastName || ''}`.trim() : 'Cliente General';
        // Selecciona la nueva venta en la UI inmediatamente con los datos correctos
        setActiveSale({
            id: newSaleObject.id,
            clientName: clientName,
            items: [], // Empieza sin items
            total: 0   // Empieza con total 0
        });
        // App.tsx ya se encargó de añadirla a openSales
    }
  };
  
  // Actualiza el estado local 'activeSale' basado en la info de 'openSales'
  const handleSelectSale = (sale: OpenSale) => {
    setActiveSale({
        id: sale.id,
        clientName: sale.clientName,
        items: (sale.items || []).map(item => ({ 
            id: item.id, 
            productId: item.productId,
            serviceId: item.serviceId,
            name: item.nameAtSale, 
            quantity: item.quantity, 
            unitPrice: Number(item.priceAtSale), 
            type: item.productId ? 'product' : 'service'
        })),
        total: sale.totalAmount // Usa el total calculado que viene de openSales
    });
  };

  // Llama a la API para eliminar un item
  const handleRemoveItem = async (saleItemId: number) => {
    if (!activeSale) return;
    try {
        // --- MODIFICACIÓN: Usar la prop ---
        await onRemoveItemFromSale(saleItemId);
        // toast.success('Item eliminado.'); // App.tsx ya lo muestra
        // Refresca openSales desde App.tsx para actualizar UI y total
        // const updatedSales = await apiService.getOpenSales(); // App.tsx ya lo hace
        // setOpenSales(updatedSales); // App.tsx ya lo hace
    } catch (error) {
        // toast.error('No se pudo eliminar el item.'); // App.tsx ya lo muestra
    }
  };
  
  // --- MODIFICACIÓN: handleConfirmPayment (Corregido) ---
  // Llama a la API para marcar la venta como pagada y notifica a App.tsx
  const handleConfirmPayment = async () => {
    if (!activeSale) return;
    try {
        await apiService.updateSaleStatus(activeSale.id, 'PAID');
        
        // ¡Aquí está la magia! Llama a la función de App.tsx
        onSaleCompleted(activeSale.id); 
        
        setActiveSale(null); // Deselecciona la venta localmente
        handleCloseModals(); // Cierra modales de pago
    } catch (error) {
        toast.error('Error al registrar el pago.');
    }
  };
  // --- FIN DE LA MODIFICACIÓN ---

  // Llama a la API para cancelar la venta
  const handleCancelSale = async () => {
    if (!activeSale || !window.confirm("¿Estás seguro de que quieres cancelar esta venta? Los productos serán devueltos al inventario.")) return;
    try {
        // --- *** MODIFICACIÓN: Usar la prop onCancelSale *** ---
        await onCancelSale(activeSale.id);
        // await apiService.updateSaleStatus(activeSale.id, 'CANCELLED'); // <-- NO USAR
        // toast.success('Venta cancelada.'); // <-- App.tsx ya lo hace
        
        // setOpenSales(prev => prev.filter(s => s.id !== activeSale.id)); // <-- App.tsx ya lo hace
        setActiveSale(null);
    } catch (error) {
        // toast.error('Error al cancelar la venta.'); // <-- App.tsx ya lo hace
        // El error ya es manejado por App.tsx
    }
  };
  
  // Simplemente deselecciona la venta activa en la UI
  const handleSaveSale = () => { setActiveSale(null); }; 
  
  // Controladores de modales
  const handleOpenPaymentModal = () => { if (activeSale && activeSale.items.length > 0) { setIsPaymentModalOpen(true); } };
  const handleCloseModals = () => { setIsPaymentModalOpen(false); setSelectedPaymentMethod(null); };
  const handleSelectPaymentMethod = (method: 'transfer' | 'cash') => { setIsPaymentModalOpen(false); setSelectedPaymentMethod(method); };
  
  // Sincroniza activeSale si openSales cambia (CRUCIAL!)
  useEffect(() => {
    if (activeSale) {
        const updatedSaleData = openSales.find(s => s.id === activeSale.id);
        
        // Si la venta activa aún existe en openSales, actualiza sus datos locales
        if (updatedSaleData) { 
            handleSelectSale(updatedSaleData); 
        } 
        // Si ya no existe (fue pagada/cancelada), deselecciónala
        else { 
            setActiveSale(null); 
        }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSales]); // Ejecuta esto CADA VEZ que openSales (la prop) cambie

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
        {/* COLUMNA 1: VENTAS ABIERTAS */}
        <div className="lg:col-span-3 bg-card p-4 rounded-xl shadow-lg flex flex-col">
            <h2 className="text-xl font-bold mb-4 text-card-foreground">Cuentas Abiertas</h2>
            
            {/* Botón "Nueva Venta" que abre el modal de clientes */}
            <button 
              onClick={() => setIsClientModalOpen(true)} 
              className="w-full flex items-center justify-center gap-2 bg-primary/10 border border-primary/30 text-primary font-semibold p-2 rounded-lg hover:bg-primary/20 transition-colors mb-4"
            >
                <PlusCircleIcon className="w-5 h-5" /> Nueva Venta
            </button>
            
            <div className="overflow-y-auto flex-grow space-y-2">
                {openSales.map((sale) => (
                    <div 
                      key={sale.id} 
                      onClick={() => handleSelectSale(sale)} 
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${ activeSale?.id === sale.id ? 'bg-primary text-primary-foreground shadow-md' : 'bg-muted/50 hover:bg-muted'}`}
                    >
                        <div className="flex justify-between font-semibold">
                          <span>{sale.clientName}</span>
                          <span>{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(sale.totalAmount)}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">ID Venta: {sale.id}</span>
                    </div>
                ))}
                {openSales.length === 0 && (
                    <div className="text-center text-muted-foreground mt-8">No hay cuentas abiertas.</div>
                )}
            </div>
        </div>

        {/* COLUMNA 2: DETALLE DE LA VENTA */}
        <div className="lg:col-span-5 bg-card p-6 rounded-xl shadow-lg flex flex-col">
            {activeSale ? (
                 <>
                <div className="flex justify-between items-start mb-4">
                   <h2 className="text-2xl font-bold text-card-foreground">Detalle Venta #{activeSale.id}</h2>
                   <div className="text-right">
                      <label className="text-xs font-medium text-muted-foreground">Cliente</label>
                      <input type="text" value={activeSale.clientName} className="w-full p-2 bg-neutral-800 text-white rounded-md mt-1 text-sm text-center" readOnly />
                   </div>
                </div>
                <div className="flex-grow overflow-y-auto -mx-6">
                    <table className="w-full text-left">
                        <thead><tr className="text-muted-foreground text-sm"><th className="px-6 py-2 font-medium">Item</th><th className="px-6 py-2 font-medium text-center">Cant.</th><th className="px-6 py-2 font-medium text-right">Precio</th><th className="px-6 py-2 font-medium text-right">Total</th><th className="px-1 py-2"></th></tr></thead>
                        <tbody>
                            {activeSale.items.map((item) => (
                                <tr key={item.id} className="border-t border-border/50">
                                    <td className="px-6 py-3 font-medium">{item.name}</td>
                                    <td className="px-6 py-3"><input type="number" value={item.quantity} className="w-16 bg-neutral-800 text-white text-center rounded-md p-1" readOnly/></td>
                                    <td className="px-6 py-3 text-right">{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(item.unitPrice)}</td>
                                    <td className="px-6 py-3 text-right font-semibold">{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(item.quantity * item.unitPrice)}</td>
                                    <td className="px-1 py-3 text-center"><button onClick={() => handleRemoveItem(item.id)} className="text-muted-foreground hover:text-red-500"><TrashIcon className="w-5 h-5" /></button></td>
                                </tr>
                            ))}
                            {activeSale.items.length === 0 && ( <tr><td colSpan={5} className="text-center p-12 text-muted-foreground">Agrega productos o servicios a la venta.</td></tr> )}
                        </tbody>
                    </table>
                </div>
                <div className="mt-auto pt-4 border-t border-border">
                    <div className="flex justify-between items-center text-3xl font-bold mb-4"><span>TOTAL:</span><span>{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(activeSale.total)}</span></div>
                    <div className="grid grid-cols-3 gap-3">
                        <button onClick={handleCancelSale} className="flex items-center justify-center gap-2 bg-muted text-muted-foreground font-semibold p-3 rounded-lg hover:bg-red-500/20 hover:text-red-500 transition-colors"><XCircleIcon className="w-5 h-5" /> Cancelar</button>
                        <button onClick={handleSaveSale} className="flex items-center justify-center gap-2 bg-muted text-muted-foreground font-semibold p-3 rounded-lg hover:bg-muted/80 transition-colors"><SaveIcon className="w-5 h-5" /> Guardar Venta</button>
                        <button onClick={handleOpenPaymentModal} className="flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold p-3 rounded-lg hover:bg-primary/90 transition-colors shadow-lg"><CreditCardIcon className="w-5 h-5" /> Pagar</button>
                    </div>
                </div>
                </>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <p className="text-lg">Selecciona una cuenta o inicia una nueva venta.</p>
                </div>
            )}
        </div>
        
        {/* COLUMNA 3: AGREGAR A LA VENTA */}
        <div className="lg:col-span-4 bg-card p-4 rounded-xl shadow-lg flex flex-col">
            <h2 className="text-xl font-bold text-card-foreground">Agregar a la Venta</h2>
            <form onSubmit={handleScanOrSearchSubmit}><input type="text" placeholder="Buscar producto o servicio..." value={productSearchTerm} onChange={(e) => setProductSearchTerm(e.target.value)} className="w-full p-2 bg-neutral-800 text-white rounded-lg my-4" /></form>
            <div className="overflow-y-auto flex-grow space-y-2">
                {allItems.filter(p => p.name.toLowerCase().includes(productSearchTerm.toLowerCase())).map(prod => (
                    <div key={`${prod.type}-${prod.id}`} onClick={() => handleAddItem(prod)} className="p-3 flex justify-between items-center bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors">
                        <div><p className="font-semibold">{prod.name}</p><p className="text-xs text-muted-foreground">{prod.type === 'product' ? `Stock: ${'stock' in prod ? (prod as Product).stock : 'N/A'}` : 'Servicio'}</p></div>
                        <span className="font-bold text-lg text-foreground">{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(Number(prod.price))}</span>
                    </div>
                ))}
                 {allItems.filter(p => p.name.toLowerCase().includes(productSearchTerm.toLowerCase())).length === 0 && productSearchTerm && (
                    <div className="text-center p-4 text-muted-foreground">No se encontraron items.</div>
                )}
            </div>
        </div>
      </div>
      
      {/* Modales */}
      <SelectClientModal isOpen={isClientModalOpen} onClose={() => setIsClientModalOpen(false)} clients={clients} onSelectClient={handleStartSaleForClient}/>
      <PaymentMethodModal isOpen={isPaymentModalOpen} onClose={handleCloseModals} onSelectMethod={handleSelectPaymentMethod} totalAmount={activeSale?.total || 0} />
      <TransferDetailsModal isOpen={selectedPaymentMethod === 'transfer'} onClose={handleCloseModals} onConfirm={handleConfirmPayment} />
      <CashPaymentModal isOpen={selectedPaymentMethod === 'cash'} onClose={handleCloseModals} onConfirm={handleConfirmPayment} totalAmount={activeSale?.total || 0} />
    </>
  );
};

export default PointOfSalePage;