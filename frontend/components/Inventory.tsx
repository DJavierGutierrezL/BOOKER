// frontend/src/components/Inventory.tsx

import React, { useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast'; // Para notificaciones
import * as apiService from '../services/apiService'; // Importamos el servicio API

// --- TIPOS DE DATOS ---
interface Barber {
    id: number;
    name: string;
    // --- MODIFICACIÓN: Añadir comisión ---
    commissionRate?: number; 
}

interface Supplier {
    id: number;
    name: string;
}

interface Category {
    id: number;
    name: string;
}

interface Product {
    id: number;
    name: string;
    barcode?: string | null; // Permitir null
    currentStock: number;
    minStock: number;
    price: number;
    cost?: number | null; // Permitir null
    supplierId?: number | null;
    categoryId?: number | null;
    createdAt?: string;
    // --- Campos añadidos para UI ---
    categoryName?: string;
    supplierName?: string;
}

interface Expense {
    id: number;
    description: string;
    amount: number;
    date: string; // ISO String date YYYY-MM-DD o completo
    barberId?: number | null;
    type: 'Gasto' | 'Préstamo';
    status?: 'Pendiente' | 'Pagado' | null;
    createdAt?: string;
    // --- Campo añadido para UI ---
    barberName?: string;
}

// --- ### NUEVOS TIPOS PARA DATOS DE VENTAS (COPIADOS DE DASHBOARD) ### ---
interface SaleItem {
    itemId: number;
    type: 'PRODUCT' | 'SERVICE';
    unitPrice: number;
    quantity: number;
    barberId?: number | null; // <-- Permitir null
    name: string;
}

interface Sale {
    id: number;
    completedAt: string; // ISO String
    items: SaleItem[];
    totalAmount: number;
}
// --- ### FIN NUEVOS TIPOS ### ---

// --- Componentes de Íconos (SIN CAMBIOS) ---
const BoxIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" > <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path> <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline> <line x1="12" y1="22.08" x2="12" y2="12"></line> </svg> );
const AlertTriangleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" > <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path> <line x1="12" y1="9" x2="12" y2="13"></line> <line x1="12" y1="17" x2="12.01" y2="17"></line> </svg> );
const DollarSignIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" > <line x1="12" y1="1" x2="12" y2="23"></line> <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path> </svg> );
const TrashIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" > <polyline points="3 6 5 6 21 6"></polyline> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path> </svg> );
const UsersIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> );

// --- ### MODAL COMPONENT (CORREGIDO) ### ---
const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; }> = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 backdrop-blur-sm">
            <div className="bg-card rounded-2xl shadow-lg w-full max-w-md m-4 border border-border flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-4 border-b border-border flex-shrink-0">
                    <h3 className="text-lg font-bold text-card-foreground">{title}</h3>
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div className="p-6 overflow-y-auto flex-grow">
                    {children}
                </div>
            </div>
        </div>
    );
};
// --- ### FIN MODAL COMPONENT ### ---


// --- Interfaz de props COMPLETA Y ACTUALIZADA ---
interface InventoryAndExpensesProps {
    products: Product[];
    expenses: Expense[];
    barbers: Barber[];
    categories: Category[];
    suppliers: Supplier[];
    sales: Sale[];
    onCreateProduct: (productData: Partial<Product>) => Promise<void>;
    onDeleteProduct: (productId: number) => Promise<void>;
    onUpdateProduct: (productId: number, productData: Partial<Product>) => Promise<any>;
    onCreateExpense: (expenseData: Partial<Expense>) => Promise<void>;
    onDeleteExpense: (expenseId: number) => Promise<void>;
    onSettleBarberPayment: (settlementData: { description: string, amount: number, barberId: number, pendingLoanIds: number[] }) => void;
    setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
    setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
    onCreateCategory: (categoryData: { name: string }) => Promise<void>;
    onDeleteCategory: (categoryId: number) => Promise<void>;
    onCreateSupplier: (supplierData: { name: string }) => Promise<void>;
    onDeleteSupplier: (supplierId: number) => Promise<void>;
    setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
    setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
}

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode }> = ({ title, value, icon }) => ( <div className="bg-accent p-4 rounded-lg flex items-center"> <div className="p-3 rounded-full bg-primary/20 text-primary mr-4">{icon}</div> <div> <p className="text-sm text-muted-foreground font-semibold capitalize">{title}</p> <p className="text-xl font-bold text-card-foreground">{value}</p> </div> </div> );

// --- El componente recibe TODAS las props ---
const Inventory: React.FC<InventoryAndExpensesProps> = ({
    products, expenses, barbers, categories, suppliers, sales,
    onCreateProduct, onDeleteProduct, onUpdateProduct,
    onCreateExpense, onDeleteExpense, onSettleBarberPayment,
    setProducts, setExpenses,
    onCreateCategory, onDeleteCategory, onCreateSupplier, onDeleteSupplier,
    setCategories, setSuppliers
}) => {
  // ... (Estados sin cambios) ...
  const [activeTab, setActiveTab] = useState<'inventory' | 'expenses'>('inventory');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isDeleteProductModalOpen, setIsDeleteProductModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Product> | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [productToAdjust, setProductToAdjust] = useState<Product | null>(null);
  const [stockAdjustment, setStockAdjustment] = useState<number | string>('');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isDeleteExpenseModalOpen, setIsDeleteExpenseModalOpen] = useState(false);
  const [currentExpense, setCurrentExpense] = useState<Partial<Expense> | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [expenseBarberFilter, setExpenseBarberFilter] = useState<string>('all');
  const [settlementTimeFilter, setSettlementTimeFilter] = useState<'day' | 'week' | 'month'>('week');
  const [settlementSelectedBarberId, setSettlementSelectedBarberId] = useState<string>('all');

  // --- Funciones de formato y cierre (sin cambios) ---
  const formatCurrency = (value: number | undefined | null) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value || 0);
  const handleCloseModals = () => {
    setIsProductModalOpen(false); setIsDeleteProductModalOpen(false); setCurrentProduct(null); setProductToDelete(null);
    setIsExpenseModalOpen(false); setIsDeleteExpenseModalOpen(false); setCurrentExpense(null); setExpenseToDelete(null);
    setIsCategoryModalOpen(false); setNewCategoryName('');
    setIsSupplierModalOpen(false); setNewSupplierName('');
    setIsStockModalOpen(false); setProductToAdjust(null); setStockAdjustment('');
  };

  // --- Manejadores de formularios y acciones (sin cambios) ---
  const handleProductFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      if (currentProduct) {
          const { name, value, type } = e.target;
          if ((name === 'categoryId' || name === 'supplierId') && value === '') {
              setCurrentProduct({ ...currentProduct, [name]: null });
          } else {
              const isNumber = type === 'number' || ['supplierId', 'categoryId', 'cost', 'price', 'currentStock', 'minStock'].includes(name) ;
              setCurrentProduct({ ...currentProduct, [name]: isNumber ? (value === '' ? undefined : parseFloat(value)) : value });
          }
      }
  };
  const handleSaveProduct = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentProduct || !currentProduct.name || currentProduct.price === undefined || currentProduct.currentStock === undefined || currentProduct.minStock === undefined) {
          return toast.error("Nombre, Precio Venta y Stock (Actual/Mín) son requeridos.");
      }
      const productDataToSend: Partial<Product> = {
          name: currentProduct.name, barcode: currentProduct.barcode || null, price: Number(currentProduct.price) || 0,
          cost: currentProduct.cost !== undefined && !isNaN(currentProduct.cost) ? Number(currentProduct.cost) : null,
          currentStock: Number(currentProduct.currentStock) || 0, minStock: Number(currentProduct.minStock) || 0,
          supplierId: currentProduct.supplierId ? Number(currentProduct.supplierId) : null,
          categoryId: currentProduct.categoryId ? Number(currentProduct.categoryId) : null,
      };
      try {
          if (currentProduct.id) { await onUpdateProduct(currentProduct.id, productDataToSend); }
          else { await onCreateProduct(productDataToSend); }
          handleCloseModals();
      } catch (error) { console.error("Error saving product:", error); }
  };
  const handleDeleteProductConfirm = async () => {
      if (productToDelete) { try { await onDeleteProduct(productToDelete.id); handleCloseModals(); } catch(error){} }
      else { handleCloseModals(); }
  };
  const handleOpenAddProductModal = () => { setCurrentProduct({ name: '', barcode: '', supplierId: null, categoryId: null, price: undefined, cost: undefined, currentStock: 0, minStock: 0 }); setIsProductModalOpen(true); };
  const handleOpenEditProductModal = (product: Product) => { setCurrentProduct({...product}); setIsProductModalOpen(true); };
  const handleOpenDeleteProductModal = (product: Product) => { setProductToDelete(product); setIsDeleteProductModalOpen(true); };
  const handleOpenStockModal = (product: Product) => { setProductToAdjust(product); setStockAdjustment(''); setIsStockModalOpen(true); };
  const handleConfirmStockAdjustment = async () => {
      const adjustment = typeof stockAdjustment === 'string' ? parseInt(stockAdjustment, 10) : stockAdjustment;
      if (!productToAdjust || isNaN(adjustment) || adjustment === 0) { 
          return toast.error("Ingresa un ajuste numérico diferente de cero."); 
      }
      const cost = Number(productToAdjust.cost) || 0;
      try {
          const updatedProduct = await apiService.updateProductStock(productToAdjust.id, adjustment);
          toast.success("Stock actualizado.");
          setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
          
          if (adjustment > 0) { 
              const totalCost = cost * adjustment;
              if (totalCost > 0) {
                  const expenseData: Partial<Expense> = {
                      description: `Ajuste de inventario (+${adjustment} uds): ${productToAdjust.name}`,
                      amount: totalCost,
                      date: new Date().toISOString().split('T')[0],
                      type: 'Gasto',
                      status: 'Pagado'
                  };
                  await onCreateExpense(expenseData); 
                  toast.success(`Gasto de ${formatCurrency(totalCost)} registrado.`);
              }
          }
          handleCloseModals();
      } catch (error) { 
          toast.error(`Error al ajustar stock: ${error instanceof Error ? error.message : 'Error desconocido'}`); 
      }
  };
  const handleAddCategory = async () => {
      if (newCategoryName.trim()) { try { await onCreateCategory({ name: newCategoryName.trim() }); setNewCategoryName(''); } catch (error) {} }
      else { toast.error("El nombre de la categoría no puede estar vacío."); }
  };
  const handleDeleteCategory = async (id: number) => { if (window.confirm("¿Seguro que quieres eliminar esta categoría? Si está asignada a productos, podría fallar.")) { try { await onDeleteCategory(id); } catch (error) {} } };
  const handleAddSupplier = async () => {
      if (newSupplierName.trim()) { try { await onCreateSupplier({ name: newSupplierName.trim() }); setNewSupplierName(''); } catch (error) {} }
      else { toast.error("El nombre del proveedor no puede estar vacío."); }
  };
  const handleDeleteSupplier = async (id: number) => { if (window.confirm("¿Seguro que quieres eliminar este proveedor? Si está asignado a productos, podría fallar.")) { try { await onDeleteSupplier(id); } catch (error) {} } };
  const handleOpenAddExpenseModal = () => { setCurrentExpense({ date: new Date().toISOString().split('T')[0], barberId: null, type: 'Gasto', status: null, amount: undefined, description: '' }); setIsExpenseModalOpen(true); };
  const handleOpenDeleteExpenseModal = (expense: Expense) => { setExpenseToDelete(expense); setIsDeleteExpenseModalOpen(true); };
  const handleExpenseFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (currentExpense) {
        const { name, value, type } = e.target;
        let newValue: string | number | null | undefined = value;
        if (type === 'number' || name === 'amount') { newValue = value === '' ? undefined : parseFloat(value); }
        else if (name === 'barberId') { newValue = value === '' || value === 'null' ? null : parseInt(value, 10); }
        else if (name === 'date') { newValue = value; }
        let newExpenseState: Partial<Expense> = { ...currentExpense, [name]: newValue };
        if (name === 'type') {
            if (value === 'Gasto') { newExpenseState.barberId = null; newExpenseState.status = null; }
            else if (value === 'Préstamo') {
                 if (!currentExpense.barberId || currentExpense.barberId === null) { newExpenseState.barberId = barbers[0]?.id || null; }
                newExpenseState.status = 'Pendiente';
            }
        }
        if (name === 'barberId' && newValue !== null) { newExpenseState.type = 'Préstamo'; newExpenseState.status = 'Pendiente'; }
        if (name === 'barberId' && newValue === null) { newExpenseState.type = 'Gasto'; newExpenseState.status = null; }
        setCurrentExpense(newExpenseState);
    }
  };
  const handleSaveExpense = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentExpense || !currentExpense.description || currentExpense.amount === undefined || currentExpense.amount <= 0 || !currentExpense.date || !currentExpense.type) { return toast.error("Descripción, monto (mayor a 0), fecha y tipo son requeridos."); }
      if (currentExpense.type === 'Préstamo' && !currentExpense.barberId) { return toast.error("Selecciona un barbero para el préstamo."); }
      const expenseDataToSend: Partial<Expense> = {
          description: currentExpense.description, amount: Number(currentExpense.amount) || 0, date: currentExpense.date,
          type: currentExpense.type, barberId: currentExpense.type === 'Préstamo' ? currentExpense.barberId : null,
          status: currentExpense.type === 'Préstamo' ? 'Pendiente' : null // <-- Estado inicial para préstamo
      };
      try { await onCreateExpense(expenseDataToSend); handleCloseModals(); } catch (error) {/* App.tsx handles error */}
  };
  const handleDeleteExpenseConfirm = async () => {
      if (expenseToDelete) { try { await onDeleteExpense(expenseToDelete.id); handleCloseModals(); } catch(error){} }
      else { handleCloseModals(); }
  };
  const handleMarkAsPaid = async (expenseId: number) => {
      try {
          const updatedExpense = await apiService.updateExpenseStatus(expenseId, 'Pagado');
          toast.success("Préstamo marcado como pagado.");
          setExpenses(prev => prev.map(e => e.id === updatedExpense.id ? updatedExpense : e));
      } catch (error) { toast.error(`Error al marcar como pagado: ${error instanceof Error ? error.message : 'Error desconocido'}`); }
  };

  // --- useMemo para cálculos (sin cambios funcionales) ---
  const formatMonthForDisplay = (monthString: string) => { const [year, month] = monthString.split('-'); const date = new Date(Number(year), Number(month) - 1); return date.toLocaleString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  const filteredExpenses = useMemo(() => {
    const validExpenses = Array.isArray(expenses) ? expenses : [];
    let tempExpenses = validExpenses;
    if (filterMonth !== 'all') { tempExpenses = tempExpenses.filter(e => e.date && e.date.startsWith(filterMonth)); }
    if (expenseBarberFilter === 'all') { return tempExpenses; }
    if (expenseBarberFilter === 'local') { return tempExpenses.filter(e => !e.barberId); }
    return tempExpenses.filter(e => String(e.barberId) === expenseBarberFilter);
  }, [expenses, filterMonth, expenseBarberFilter]);
  const expenseTotals = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), diff).toISOString().split('T')[0];
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const fortnightAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const monthTotal = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    const filterAndSum = (startDateStr: string, endDateStr?: string) =>
        filteredExpenses
            .filter(e => {
                if (!e.date) return false;
                const expenseDateOnly = e.date.split('T')[0];
                return expenseDateOnly >= startDateStr && (!endDateStr || expenseDateOnly <= endDateStr);
             })
            .reduce((sum, e) => sum + (e.amount || 0), 0);

    return {
      day: filterAndSum(todayStr, todayStr),
      week: filterAndSum(startOfWeek),
      fortnight: filterAndSum(fortnightAgo),
      month: filterMonth === 'all' ? filterAndSum(startOfMonth) : monthTotal,
      monthTitle: filterMonth === 'all' ? 'Gasto del Mes Actual' : `Gasto de ${formatMonthForDisplay(filterMonth)}`,
    };
  }, [filteredExpenses, filterMonth]);
  const availableMonths = useMemo(() => {
      const validExpenses = Array.isArray(expenses) ? expenses : [];
      const monthSet = new Set(validExpenses.map(e => e.date ? e.date.substring(0, 7) : '').filter(Boolean));
      return Array.from(monthSet).sort().reverse();
  }, [expenses]);
  const filteredProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];
    if (productCategoryFilter === 'all') return products;
    return products.filter(p => String(p.categoryId) === productCategoryFilter);
  }, [products, productCategoryFilter]);
  const loanStats = useMemo(() => {
      const pendingLoans = expenses.filter(e => e.type === 'Préstamo' && e.status === 'Pendiente');
      const totalOutstandingLoans = pendingLoans.reduce((sum, loan) => sum + loan.amount, 0);
      return { totalOutstandingLoans, numberOfPendingLoans: pendingLoans.length };
  }, [expenses]);

  // --- ### barberFinancials con lógica de comisión ### ---
  const barberFinancials = useMemo(() => {
      if (settlementSelectedBarberId === 'all') return null;
      const barberId = parseInt(settlementSelectedBarberId, 10);
      const selectedBarber = barbers.find(b => b.id === barberId);
      if (!selectedBarber) return null;

      // --- MODIFICACIÓN: Obtener tasa de comisión ---
      const commissionRate = (selectedBarber.commissionRate || 50) / 100; // Ej: 0.50

      const now = new Date();
      let startDate = new Date();
      let endDate = new Date(now);
      let periodLabel = '';

      // (Lógica de fechas sin cambios)
      switch (settlementTimeFilter) {
          case 'day':
              startDate.setUTCHours(0, 0, 0, 0);
              endDate.setUTCHours(23, 59, 59, 999);
              periodLabel = `Hoy (${startDate.toLocaleDateString('es-CO', { timeZone: 'UTC' })})`;
              break;
          case 'week':
              const currentUTCDateW = now.getUTCDate();
              const currentUTCDayW = now.getUTCDay();
              const firstDayOfWeekDiffW = currentUTCDateW - currentUTCDayW + (currentUTCDayW === 0 ? -6 : 1);
              startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), firstDayOfWeekDiffW));
              endDate.setUTCHours(23, 59, 59, 999);
              periodLabel = `Esta Semana (hasta ${endDate.toLocaleDateString('es-CO', { timeZone: 'UTC' })})`;
              break;
          case 'month':
          default:
              startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
              endDate.setUTCHours(23, 59, 59, 999);
              periodLabel = `Este Mes (${startDate.toLocaleString('es-CO', { month: 'long', timeZone: 'UTC' })})`;
              break;
      }

      // (Lógica de gastos sin cambios)
      const expensesInPeriod = expenses.filter(e => {
          if (!e.date) return false;
          try {
             const expenseDate = new Date(e.date + (e.date.includes('T') ? '' : 'T00:00:00Z'));
             return !isNaN(expenseDate.getTime()) && expenseDate >= startDate && expenseDate <= endDate;
          } catch (dateError) { return false; }
      });

      // (Lógica de liquidación existente)
      // --- MODIFICACIÓN: Comprobación de liquidación más flexible ---
      const existingSettlement = expensesInPeriod.find(exp =>
          exp.type === 'Gasto' &&
          exp.status === 'Pagado' &&
          exp.barberId === barberId &&
          exp.description.startsWith('Liquidación servicios') // <-- Más flexible
      );

      let totalGenerated = 0;
      if (!existingSettlement) {
          totalGenerated = sales
              .filter(s => {
                   if (!s.completedAt) return false;
                   try {
                      const completedDate = new Date(s.completedAt);
                      return !isNaN(completedDate.getTime()) && completedDate >= startDate && completedDate <= endDate;
                   } catch (dateError) { return false; }
              })
              .flatMap(s => s.items)
              .filter(item => item.type === 'SERVICE' && item.barberId === barberId)
              .reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      } else {
         console.log("Settlement already exists for this period, setting services to 0.");
      }

      // (Lógica de préstamos pendientes sin cambios)
      const pendingLoans = expensesInPeriod.filter(exp => exp.barberId === barberId && exp.type === 'Préstamo' && exp.status === 'Pendiente');
      const totalPendingLoans = pendingLoans.reduce((sum, exp) => sum + exp.amount, 0);

      // --- MODIFICACIÓN: Calcular Comisión y Neto a Pagar ---
      const commissionToPay = totalGenerated * commissionRate;
      const netToPay = commissionToPay - totalPendingLoans;
      
      return {
          totalGenerated,
          commissionToPay, // <-- Nuevo valor devuelto
          totalPendingLoans, 
          netToPay, // <-- Valor actualizado
          pendingLoanIds: pendingLoans.map(p => p.id), 
          periodLabel
      };
      // --- FIN MODIFICACIÓN ---
  }, [expenses, sales, settlementSelectedBarberId, settlementTimeFilter, barbers]);


  const handleSettlePayment = () => {
      if (!barberFinancials || settlementSelectedBarberId === 'all') return;
      const barberId = parseInt(settlementSelectedBarberId, 10);
      const barberName = barbers.find(b => b.id === barberId)?.name || 'Desconocido';
      
      // --- MODIFICACIÓN: Registrar la COMISIÓN BRUTA como el gasto ---
      const commissionAmount = barberFinancials.commissionToPay;
      
      const description = `Liquidación ${barberName} (${barberFinancials.periodLabel}). Comisión: ${formatCurrency(commissionAmount)}`;
      
      // El 'amount' que se registra como gasto es la comisión total (costo operativo).
      // 'handleSettleBarberPayment' en App.tsx se encargará de
      // 1. Registrar este 'amount' como gasto.
      // 2. Marcar los 'pendingLoanIds' como 'Pagado'.
      onSettleBarberPayment({
          description: description, 
          amount: commissionAmount, // <-- ENVIAMOS LA COMISIÓN TOTAL
          barberId: barberId, 
          pendingLoanIds: barberFinancials.pendingLoanIds,
      });
      // --- FIN MODIFICACIÓN ---
  };

  // --- JSX RENDER ---
  return (
    <>
      <div className="bg-card p-4 md:p-8 rounded-2xl shadow-lg border border-border">
        {/* ... (Encabezado y Tabs sin cambios) ... */}
        <h2 className="text-2xl font-bold text-card-foreground mb-4">Inventario y Gastos</h2>
        <div className="flex border-b border-border mb-6">
          <button onClick={() => setActiveTab('inventory')} className={`py-2 px-4 font-semibold ${activeTab === 'inventory' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}>Inventario</button>
          <button onClick={() => setActiveTab('expenses')} className={`py-2 px-4 font-semibold ${activeTab === 'expenses' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}>Gastos y Préstamos</button>
        </div>

        {/* --- PESTAÑA INVENTARIO --- */}
        {activeTab === 'inventory' && (
           <div>
            {/* ... (Contenido Inventario sin cambios) ... */}
            <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                    <h3 className="text-xl font-bold text-card-foreground">Productos</h3>
                    <select
                        onChange={(e) => setProductCategoryFilter(e.target.value)}
                        value={productCategoryFilter}
                        className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white text-sm"
                    >
                        <option value="all">Todas las Categorías</option>
                        {categories.map(cat => ( <option key={cat.id} value={String(cat.id)}>{cat.name}</option> ))}
                    </select>
                </div>
                <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setIsCategoryModalOpen(true)} className="text-sm bg-muted text-muted-foreground font-semibold py-2 px-4 rounded-lg hover:bg-accent transition-colors">Categorías</button>
                    <button onClick={() => setIsSupplierModalOpen(true)} className="text-sm bg-muted text-muted-foreground font-semibold py-2 px-4 rounded-lg hover:bg-accent transition-colors">Proveedores</button>
                    <button onClick={handleOpenAddProductModal} className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg shadow hover:bg-primary-hover transition-colors flex items-center justify-center">
                        <BoxIcon className="w-5 h-5 mr-2" /> Añadir Producto
                    </button>
                </div>
            </div>
            <div className="overflow-x-auto responsive-table">
              <table className="min-w-full bg-card">
                  <thead className="bg-accent">
                      <tr>
                          <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Producto</th>
                          <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Código</th>
                          <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Categoría</th>
                          <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Proveedor</th>
                          <th className="py-3 px-6 text-right text-sm font-semibold text-accent-foreground">Precio Venta</th>
                          <th className="py-3 px-6 text-center text-sm font-semibold text-accent-foreground">Stock (Actual/Mín)</th>
                          <th className="py-3 px-6 text-center text-sm font-semibold text-accent-foreground">Estado</th>
                          <th className="py-3 px-6 text-center text-sm font-semibold text-accent-foreground">Acciones</th>
                      </tr>
                  </thead>
              <tbody className="text-card-foreground">
                  {filteredProducts.map((product) => {
                      const category = product.categoryName || 'General';
                      const supplier = product.supplierName || 'General';
                      return (
                          <tr key={product.id} className="border-b border-border hover:bg-accent">
                              <td data-label="Producto" className="py-4 px-6 font-medium">{product.name}</td>
                              <td data-label="Código" className="py-4 px-6 font-mono text-sm text-muted-foreground">{product.barcode || '-'}</td>
                              <td data-label="Categoría" className="py-4 px-6 text-sm text-muted-foreground">{category}</td>
                              <td data-label="Proveedor" className="py-4 px-6 text-sm text-muted-foreground">{supplier}</td>
                              <td data-label="Precio Venta" className="py-4 px-6 text-right font-mono">{formatCurrency(product.price)}</td>
                              <td data-label="Stock" className="py-4 px-6 text-center font-mono">{product.currentStock} / {product.minStock}</td>
                              <td data-label="Estado" className="py-4 px-6 text-center">
                                  {product.currentStock <= 0 ? ( <span className="flex items-center justify-center text-red-500 font-semibold"><AlertTriangleIcon className="w-5 h-5 mr-1" />Agotado</span> ) :
                                   product.currentStock <= product.minStock ? ( <span className="flex items-center justify-center text-yellow-500 font-semibold"><AlertTriangleIcon className="w-5 h-5 mr-1" />Bajo</span> ) :
                                   ( <span className="text-green-500 font-semibold">OK</span> )}
                              </td>
                              <td data-label="Acciones" className="py-4 px-6 text-center">
                                  <div className="flex justify-center items-center gap-4 flex-wrap">
                                      <button onClick={() => handleOpenEditProductModal(product)} className="text-primary hover:text-primary/80 font-bold text-sm">Editar</button>
                                      <button onClick={() => handleOpenStockModal(product)} className="text-green-500 hover:text-green-400 font-bold text-sm">Ajustar</button>
                                      <button onClick={() => handleOpenDeleteProductModal(product)} className="text-red-500 hover:text-red-700 font-bold text-sm">Eliminar</button>
                                  </div>
                              </td>
                          </tr>
                      );
                  })}
              </tbody>
              </table>
              {filteredProducts.length === 0 && <div className="text-center p-8 text-muted-foreground">No hay productos para mostrar. Añade uno para empezar.</div>}
            </div>
          </div>
        )}

        {/* --- PESTAÑA GASTOS Y PRÉSTAMOS (MODIFICADA) --- */}
        {activeTab === 'expenses' && (
          <div>
            {/* ... (Controles y Estadísticas sin cambios) ... */}
             <div className="flex flex-col md:flex-row justify-between md:items-center mb-6">
                <h3 className="text-xl font-bold text-card-foreground mb-4 md:mb-0">Gestión de Gastos y Préstamos</h3>
                <button onClick={handleOpenAddExpenseModal} className="w-full md:w-auto bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg shadow hover:bg-primary-hover transition-colors flex items-center justify-center">
                    <DollarSignIcon className="w-5 h-5 mr-2" /> Añadir Registro
                </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-8">
                <StatCard title="Gasto Hoy" value={formatCurrency(expenseTotals.day)} icon={<DollarSignIcon className="w-6 h-6"/>} />
                <StatCard title="Gasto Semana" value={formatCurrency(expenseTotals.week)} icon={<DollarSignIcon className="w-6 h-6"/>} />
                <StatCard title="Gasto 15 Días" value={formatCurrency(expenseTotals.fortnight)} icon={<DollarSignIcon className="w-6 h-6"/>} />
                <StatCard title={expenseTotals.monthTitle} value={formatCurrency(expenseTotals.month)} icon={<DollarSignIcon className="w-6 h-6"/>} />
                <StatCard title="Total Préstamos Pendientes" value={formatCurrency(loanStats.totalOutstandingLoans)} icon={<UsersIcon className="w-6 h-6"/>} />
                <StatCard title="# Préstamos Activos" value={String(loanStats.numberOfPendingLoans)} icon={<UsersIcon className="w-6 h-6"/>} />
            </div>

            {/* --- Sección Liquidación --- */}
            <div className="bg-accent/50 p-6 rounded-2xl shadow-lg border border-border mb-8">
                 <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
                    <h3 className="text-xl font-semibold flex items-center text-card-foreground"><UsersIcon className="w-6 h-6 mr-3"/> Liquidación por Barbero</h3>
                    <div className="flex items-center gap-2">
                        <select value={settlementTimeFilter} onChange={e => setSettlementTimeFilter(e.target.value as any)} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white text-sm"> <option value="day">Hoy</option> <option value="week">Esta Semana</option> <option value="month">Este Mes</option> </select>
                        <select value={settlementSelectedBarberId} onChange={e => setSettlementSelectedBarberId(e.target.value)} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white text-sm"> <option value="all">Seleccione un Barbero</option> {barbers.map(barber => <option key={barber.id} value={barber.id}>{barber.name}</option>)} </select>
                    </div>
                </div>
                 
                 {/* --- MODIFICACIÓN: Mostrar nuevos campos de comisión --- */}
                 {barberFinancials !== null ? ( 
                    <div className="space-y-4"> 
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center"> 
                            <div className="bg-muted p-3 rounded-lg"> 
                                <p className="text-sm text-muted-foreground">Total en Servicios ({settlementTimeFilter})</p> 
                                <p className="text-2xl font-bold text-green-500">{formatCurrency(barberFinancials.totalGenerated)}</p> 
                            </div> 
                            <div className="bg-muted p-3 rounded-lg">
                                <p className="text-sm text-muted-foreground">Comisión del Barbero</p>
                                <p className="text-2xl font-bold text-card-foreground">{formatCurrency(barberFinancials.commissionToPay)}</p>
                            </div>
                            <div className="bg-muted p-3 rounded-lg"> 
                                <p className="text-sm text-muted-foreground">Deudas Pendientes</p> 
                                <p className="text-2xl font-bold text-red-500">{formatCurrency(barberFinancials.totalPendingLoans)}</p> 
                            </div> 
                        </div> 
                        <div className="bg-primary/10 p-4 rounded-lg border border-primary text-center"> 
                            <p className="text-lg font-semibold text-primary">Liquidación (Efectivo a Pagar)</p> 
                            <p className="text-4xl font-bold text-primary">{formatCurrency(barberFinancials.netToPay)}</p> 
                        </div> 
                        <button 
                            onClick={handleSettlePayment} 
                            className="w-full mt-2 bg-primary text-primary-foreground font-bold py-3 px-4 rounded-lg shadow hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed" 
                            disabled={barberFinancials.totalGenerated === 0 || (barberFinancials.commissionToPay <= 0 && barberFinancials.pendingLoanIds.length === 0)} 
                            title={barberFinancials.totalGenerated === 0 ? "Ya liquidado para este período" : (barberFinancials.commissionToPay <= 0 && barberFinancials.pendingLoanIds.length === 0) ? "No hay monto a liquidar ni préstamos pendientes" : "Liquidar y registrar gasto"}> 
                            Liquidar y Registrar Gasto 
                        </button> 
                    </div> 
                 ) : ( 
                    <div className="text-center text-muted-foreground p-8">Seleccione un barbero y un periodo para calcular su liquidación.</div> 
                 )}
                 {/* --- FIN MODIFICACIÓN --- */}
            </div>

            {/* --- Tabla de Gastos/Préstamos --- */}
            <div className="mb-4 flex flex-col sm:flex-row justify-end gap-4">
              <select onChange={(e) => setExpenseBarberFilter(e.target.value)} value={expenseBarberFilter} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white"> <option value="all">Ver Todos</option> <option value="local">Solo Gastos del Local</option> {barbers.map(barber => ( <option key={barber.id} value={String(barber.id)}>{barber.name}</option> ))} </select>
              <select onChange={(e) => setFilterMonth(e.target.value)} value={filterMonth} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white"> <option value="all">Todos los Meses</option> {availableMonths.map(month => ( <option key={month} value={month}>{formatMonthForDisplay(month)}</option> ))} </select>
            </div>
            <div className="overflow-x-auto responsive-table">
                <table className="min-w-full bg-card">
                    <thead className="bg-accent">
                        <tr>
                            <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Fecha</th>
                            <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Descripción</th>
                            <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Asignado</th>
                            <th className="py-3 px-6 text-left text-sm font-semibold text-accent-foreground">Tipo</th>
                            <th className="py-3 px-6 text-center text-sm font-semibold text-accent-foreground">Estado</th>
                            <th className="py-3 px-6 text-right text-sm font-semibold text-accent-foreground">Monto</th>
                            <th className="py-3 px-6 text-center text-sm font-semibold text-accent-foreground">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="text-card-foreground">
                        {filteredExpenses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((expense) => {
                            const assignedTo = expense.barberId ? barbers.find(b => b.id === expense.barberId)?.name : 'Local';
                            return (
                                <tr key={expense.id} className="border-b border-border hover:bg-accent">
                                    <td data-label="Fecha" className="py-4 px-6 font-medium">{new Date(expense.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })}</td>
                                    <td data-label="Descripción" className="py-4 px-6">{expense.description}</td>
                                    <td data-label="Asignado" className="py-4 px-6 text-sm text-muted-foreground">{assignedTo}</td>
                                    <td data-label="Tipo" className="py-4 px-6 text-sm font-semibold">{expense.type}</td>
                                    <td data-label="Estado" className="py-4 px-6 text-center">
                                        {expense.status === 'Pendiente' && <span className="px-2 py-1 text-xs font-bold text-red-800 bg-red-200 rounded-full">Pendiente</span>}
                                        {expense.status === 'Pagado' && <span className="px-2 py-1 text-xs font-bold text-green-800 bg-green-200 rounded-full">Pagado</span>}
                                        {!expense.status && expense.type === 'Gasto' && '-'}
                                    </td>
                                    <td data-label="Monto" className="py-4 px-6 text-right font-mono">{formatCurrency(expense.amount)}</td>
                                    <td data-label="Acciones" className="py-4 px-6 text-center">
                                        <div className="flex justify-center items-center gap-2 flex-wrap">
                                            {expense.type === 'Préstamo' && expense.status === 'Pendiente' && (
                                                <button onClick={() => handleMarkAsPaid(expense.id)} className="text-green-500 hover:text-green-400 font-bold text-sm">Pagado</button>
                                            )}
                                            <button onClick={() => handleOpenDeleteExpenseModal(expense)} className="text-red-500 hover:text-red-700 font-bold text-sm">Eliminar</button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {filteredExpenses.length === 0 && <div className="text-center p-8 text-muted-foreground">No hay registros para mostrar.</div>}
            </div>
          </div>
        )}
      </div>

      {/* --- MODALES (Usan el componente Modal corregido) --- */}
      <Modal isOpen={isProductModalOpen} onClose={handleCloseModals} title={currentProduct?.id ? 'Editar Producto' : 'Registrar Nuevo Producto'}>
          <form onSubmit={handleSaveProduct} className="space-y-4">
              <div><label htmlFor="name" className="block text-sm font-medium text-muted-foreground mb-1">Nombre</label><input type="text" name="name" id="name" value={currentProduct?.name || ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required /></div>
              <div><label htmlFor="barcode" className="block text-sm font-medium text-muted-foreground mb-1">Código de Barras</label><input type="text" name="barcode" id="barcode" value={currentProduct?.barcode || ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" placeholder="Opcional..." /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label htmlFor="categoryId" className="block text-sm font-medium text-muted-foreground mb-1">Categoría</label>
                  <select name="categoryId" id="categoryId" value={currentProduct?.categoryId ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white">
                      <option value="">General</option>
                      {categories.map(cat => <option key={cat.id} value={String(cat.id)}>{cat.name}</option>)}
                  </select>
                </div>
                <div><label htmlFor="supplierId" className="block text-sm font-medium text-muted-foreground mb-1">Proveedor</label>
                  <select name="supplierId" id="supplierId" value={currentProduct?.supplierId ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white">
                      <option value="">General</option>
                      {suppliers.map(sup => <option key={sup.id} value={String(sup.id)}>{sup.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div><label htmlFor="cost" className="block text-sm font-medium text-muted-foreground mb-1">Costo (COP)</label><input type="number" name="cost" id="cost" value={currentProduct?.cost ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" min="0" step="any" /></div>
                  <div><label htmlFor="price" className="block text-sm font-medium text-muted-foreground mb-1">Precio Venta (COP)</label><input type="number" name="price" id="price" value={currentProduct?.price ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required min="0" step="any" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div><label htmlFor="currentStock" className="block text-sm font-medium text-muted-foreground mb-1">Stock Actual</label><input type="number" name="currentStock" id="currentStock" value={currentProduct?.currentStock ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required min="0" step="1"/></div>
                  <div><label htmlFor="minStock" className="block text-sm font-medium text-muted-foreground mb-1">Stock Mínimo</label><input type="number" name="minStock" id="minStock" value={currentProduct?.minStock ?? ''} onChange={handleProductFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required min="0" step="1"/></div>
              </div>
              <div className="mt-6 flex justify-end space-x-4"><button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button><button type="submit" className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">{currentProduct?.id ? 'Guardar Cambios' : 'Crear Producto'}</button></div>
          </form>
      </Modal>
      <Modal isOpen={isCategoryModalOpen} onClose={handleCloseModals} title="Gestionar Categorías">
          <div className="space-y-4">
              <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                  {categories.map(cat => (
                      <div key={cat.id} className="flex justify-between items-center bg-muted p-2 rounded-lg">
                          <span className="text-card-foreground">{cat.name}</span>
                          <button onClick={() => handleDeleteCategory(cat.id)} className="text-red-500 hover:text-red-700"><TrashIcon className="w-5 h-5" /></button>
                      </div>
                  ))}
                   {categories.length === 0 && <p className="text-center text-muted-foreground p-4">No hay categorías creadas.</p>}
              </div>
              <div className="border-t border-border pt-4">
                  <label className="block text-sm font-medium text-muted-foreground mb-1">Añadir Nueva Categoría</label>
                  <div className="flex gap-2">
                      <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Nombre" className="flex-grow p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" />
                      <button onClick={handleAddCategory} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">Añadir</button>
                  </div>
              </div>
          </div>
      </Modal>
      <Modal isOpen={isSupplierModalOpen} onClose={handleCloseModals} title="Gestionar Proveedores">
          <div className="space-y-4">
              <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                  {suppliers.map(sup => (
                      <div key={sup.id} className="flex justify-between items-center bg-muted p-2 rounded-lg">
                          <span className="text-card-foreground">{sup.name}</span>
                          <button onClick={() => handleDeleteSupplier(sup.id)} className="text-red-500 hover:text-red-700"><TrashIcon className="w-5 h-5" /></button>
                      </div>
                  ))}
                   {suppliers.length === 0 && <p className="text-center text-muted-foreground p-4">No hay proveedores creados.</p>}
              </div>
              <div className="border-t border-border pt-4">
                  <label className="block text-sm font-medium text-muted-foreground mb-1">Añadir Nuevo Proveedor</label>
                  <div className="flex gap-2">
                      <input type="text" value={newSupplierName} onChange={(e) => setNewSupplierName(e.target.value)} placeholder="Nombre" className="flex-grow p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" />
                      <button onClick={handleAddSupplier} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">Añadir</button>
                  </div>
              </div>
          </div>
      </Modal>
      <Modal isOpen={isStockModalOpen} onClose={handleCloseModals} title={`Ajustar Stock: "${productToAdjust?.name}"`}>
          <div className="space-y-4">
              <div className="bg-muted p-3 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground">Stock Actual</p>
                  <p className="text-3xl font-bold text-card-foreground">{productToAdjust?.currentStock} <span className="text-base font-normal">unidades</span></p>
              </div>
              <div>
                  <label htmlFor="stockAdjustment" className="block text-sm font-medium text-muted-foreground mb-1">Ajuste (+/- unidades)</label>
                  <input id="stockAdjustment" type="number" value={stockAdjustment} onChange={(e) => setStockAdjustment(e.target.value)} placeholder="Ej: 10 ó -5" className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white text-center text-lg" autoFocus />
              </div>
              <div className="mt-6 flex justify-end space-x-4">
                  <button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button>
                  <button type="button" onClick={handleConfirmStockAdjustment} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">Confirmar</button>
              </div>
          </div>
      </Modal>
      <Modal isOpen={isDeleteProductModalOpen} onClose={handleCloseModals} title="Confirmar Eliminación">
          <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/50">
                  <AlertTriangleIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <p className="mt-4 text-card-foreground">¿Seguro que quieres eliminar <strong>{productToDelete?.name}</strong>?</p>
              <p className="text-sm text-muted-foreground">Esta acción es irreversible.</p>
          </div>
          <div className="mt-6 flex justify-center space-x-4">
              <button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button>
              <button type="button" onClick={handleDeleteProductConfirm} className="px-4 py-2 bg-red-600 text-white font-bold rounded-lg shadow hover:bg-red-700">Eliminar</button>
          </div>
      </Modal>
      <Modal isOpen={isExpenseModalOpen} onClose={handleCloseModals} title={currentExpense?.id ? 'Editar Gasto/Préstamo' : 'Añadir Gasto/Préstamo'}>
          <form onSubmit={handleSaveExpense} className="space-y-4">
              <div><label className="block text-sm font-medium text-muted-foreground mb-2">Tipo</label><div className="flex gap-2 p-1 bg-muted rounded-lg"><button type="button" onClick={() => handleExpenseFormChange({ target: { name: 'type', value: 'Gasto' } } as any)} className={`flex-1 p-2 rounded-md text-sm font-semibold transition-colors ${currentExpense?.type === 'Gasto' ? 'bg-card text-card-foreground shadow' : 'text-muted-foreground hover:bg-card/50'}`}>Gasto</button><button type="button" onClick={() => handleExpenseFormChange({ target: { name: 'type', value: 'Préstamo' } } as any)} className={`flex-1 p-2 rounded-md text-sm font-semibold transition-colors ${currentExpense?.type === 'Préstamo' ? 'bg-card text-card-foreground shadow' : 'text-muted-foreground hover:bg-card/50'}`}>Préstamo</button></div></div>
              <div><label htmlFor="description" className="block text-sm font-medium text-muted-foreground mb-1">Descripción</label><input type="text" name="description" id="description" value={currentExpense?.description || ''} onChange={handleExpenseFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required /></div>
              {currentExpense?.type === 'Préstamo' && ( <div><label htmlFor="barberId" className="block text-sm font-medium text-muted-foreground mb-1">Asignar a</label><select name="barberId" id="barberId" value={currentExpense?.barberId ?? ''} onChange={handleExpenseFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required={currentExpense?.type === 'Préstamo'}><option value="">Selecciona...</option>{barbers.map(barber => ( <option key={barber.id} value={String(barber.id)}>{barber.name}</option> ))}</select></div> )}
              <div className="grid grid-cols-2 gap-4">
                <div><label htmlFor="amount" className="block text-sm font-medium text-muted-foreground mb-1">Monto (COP)</label><input type="number" name="amount" id="amount" value={currentExpense?.amount ?? ''} onChange={handleExpenseFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required min="0.01" step="any" /></div>
                <div><label htmlFor="date" className="block text-sm font-medium text-muted-foreground mb-1">Fecha</label><input type="date" name="date" id="date" value={typeof currentExpense?.date === 'string' ? currentExpense.date.split('T')[0] : ''} onChange={handleExpenseFormChange} className="w-full p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" required max={new Date().toISOString().split("T")[0]}/></div>
              </div>
              <div className="mt-6 flex justify-end space-x-4"><button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button><button type="submit" className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">Guardar</button></div>
          </form>
      </Modal>
      <Modal isOpen={isDeleteExpenseModalOpen} onClose={handleCloseModals} title="Confirmar Eliminación">
          <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/50">
                  <AlertTriangleIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <p className="mt-4 text-card-foreground">¿Seguro que quieres eliminar el registro <strong>"{expenseToDelete?.description}"</strong>?</p>
              <p className="text-sm text-muted-foreground">Esta acción es irreversible.</p>
          </div>
          <div className="mt-6 flex justify-center space-x-4">
              <button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button>
              <button type="button" onClick={handleDeleteExpenseConfirm} className="px-4 py-2 bg-red-600 text-white font-bold rounded-lg shadow hover:bg-red-700">Eliminar</button>
          </div>
      </Modal>
    </>
  );
};

export default Inventory;