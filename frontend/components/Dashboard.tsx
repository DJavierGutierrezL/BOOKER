// frontend/src/components/Dashboard.tsx

import React, { useState, useMemo } from 'react';
// --- MODIFICACIÓN: Añadimos ReferenceLine ---
import {
    LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, BarChart, Bar, CartesianGrid, ReferenceLine
} from 'recharts';
import { Client, Service, Appointment } from '../types';

// --- MODIFICACIÓN: Rutas de importación de íconos corregidas ---
import { CalendarIcon } from './icons/CalendarIcon';
import { DollarSignIcon } from './icons/DollarSignIcon';
import { UsersIcon } from './icons/UsersIcon';
import { HistoryIcon } from './icons/HistoryIcon';
import { ShoppingCartIcon } from './icons/ShoppingCartIcon';
// --- NUEVA IMPORTACIÓN ---
import SaleDetailModal from './SaleDetailModal'; // Importamos el modal de detalles

// --- NUEVOS TIPOS Y DATOS DE EJEMPLO PARA EL DASHBOARD FINANCIERO ---
interface Barber {
    id: number;
    name: string;
}

interface Product {
    id: number;
    cost: number;
}

interface SaleItem {
    itemId: number;
    type: 'PRODUCT' | 'SERVICE';
    unitPrice: number;
    quantity: number;
    barberId?: number;
    name: string;
}

interface Sale {
    id: number;
    completedAt: string; // ISO String
    items: SaleItem[];
    totalAmount: number;
}

interface Expense {
    id: number;
    amount: number;
    date: string; // ISO String o YYYY-MM-DD
    barberId?: number | null;
    type: 'Gasto' | 'Préstamo';
    status: 'Pendiente' | 'Pagado' | null;
}

// --- VALORES POR DEFECTO AHORA SERÁN ARRAYS VACÍOS ---
const mockBarbers: Barber[] = [];
const mockSales: Sale[] = [];
const mockProducts: Product[] = [];
const mockExpenses: Expense[] = [];


// --- PROPS ACTUALIZADAS PARA EL DASHBOARD ---
interface DashboardProps {
    appointments: Appointment[];
    clients: Client[];
    services: Service[];
    expenses: Expense[];
    sales?: Sale[];
    products?: Product[];
    barbers?: Barber[];
    onUpdateAppointment?: (appointmentId: number, updatedData: any) => void;
    onDeleteAppointment?: (appointmentId: number) => void;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; }> = ({ title, value, icon }) => (
    <div className="bg-card p-6 rounded-2xl shadow-lg flex items-center border border-border transition-transform hover:scale-105">
        <div className="p-4 bg-primary/10 text-primary rounded-full mr-4">{icon}</div>
        <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold text-card-foreground">{value}</p>
        </div>
    </div>
);

// --- MODIFICACIÓN DE PROPS: Añadimos valores por defecto vacíos y quitamos onSettle ---
const Dashboard: React.FC<DashboardProps> = ({
    appointments, clients, services,
    expenses = mockExpenses,
    sales = mockSales,
    products = mockProducts,
    barbers = mockBarbers
}) => {

    const [timeFilter, setTimeFilter] = useState<'day' | 'week' | 'month'>('week');
    const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

    const formatCurrency = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);

    // --- CÁLCULOS FINANCIEROS (CON CORRECCIÓN DE ZONA HORARIA Y CÁLCULO DE DOMINIO Y) ---
    const financialData = useMemo(() => {
        const now = new Date();
        let startDate = new Date();
        
        // --- MODIFICACIÓN: Eliminada la variable 'timeUnit' ---
        switch (timeFilter) {
            case 'day': 
                startDate.setHours(0, 0, 0, 0); 
                break;
            case 'week': 
                startDate.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)); 
                startDate.setHours(0, 0, 0, 0); 
                break;
            case 'month': 
            default: 
                startDate = new Date(now.getFullYear(), now.getMonth(), 1); 
                startDate.setHours(0, 0, 0, 0); 
                break;
        }

        const expensesInPeriod = expenses.filter(e => new Date(e.date.split('T')[0].replace(/-/g, '/')) >= startDate);
        const salesInPeriod = sales.filter(s => new Date(s.completedAt) >= startDate);

        const totalRevenue = salesInPeriod.reduce((sum, sale) => sum + sale.totalAmount, 0);
        const productCosts = salesInPeriod.flatMap(s => s.items).filter(item => item.type === 'PRODUCT').reduce((sum, item) => { const product = products.find(p => p.id === item.itemId); return sum + (product ? product.cost * item.quantity : 0); }, 0);
        const localExpenses = expensesInPeriod.filter(e => e.type === 'Gasto').reduce((sum, exp) => sum + exp.amount, 0);
        const totalOperationalCosts = productCosts + localExpenses;
        const netProfit = totalRevenue - totalOperationalCosts;

        const chartDataMap = new Map<string, { Ingresos: number; Costos: number; Ganancia: number; Préstamos: number }>();
        const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        
        // --- MODIFICACIÓN: 'processDate' simplificado ---
        // Ahora agrupa todo bajo "Hoy" si el filtro es "day"
        const processDate = (date: Date) => {
            if (timeFilter === 'day') return "Hoy"; // Agrupa todo en una sola barra
            if (timeFilter === 'week') return weekDays[date.getDay()];
            return String(date.getDate()); // Default para 'month'
        };
        // --- FIN DE LA MODIFICACIÓN ---

        salesInPeriod.forEach(sale => { const key = processDate(new Date(sale.completedAt)); const entry = chartDataMap.get(key) || { Ingresos: 0, Costos: 0, Ganancia: 0, Préstamos: 0 }; entry.Ingresos += sale.totalAmount; const saleProductCosts = sale.items.filter(i => i.type === 'PRODUCT').reduce((sum, i) => { const p = products.find(prod => prod.id === i.itemId); return sum + (p ? p.cost * i.quantity : 0); }, 0); entry.Costos += saleProductCosts; chartDataMap.set(key, entry); });
        expensesInPeriod.forEach(expense => {
            const dateKey = new Date(expense.date.split('T')[0].replace(/-/g, '/'));
            const key = processDate(dateKey);
            const entry = chartDataMap.get(key) || { Ingresos: 0, Costos: 0, Ganancia: 0, Préstamos: 0 };
            if (expense.type === 'Gasto') { entry.Costos += expense.amount; }
            else if (expense.type === 'Préstamo') { entry.Préstamos += expense.amount; }
            chartDataMap.set(key, entry);
        });

        const chartData = Array.from(chartDataMap.entries()).map(([name, values]) => ({ name, ...values, Ganancia: values.Ingresos - values.Costos }));

        const allValues = chartData.flatMap(d => [d.Ingresos, d.Costos, d.Préstamos, d.Ganancia]);
        const minValue = Math.min(0, ...allValues); 
        const maxValue = Math.max(0, ...allValues);
        const padding = Math.max(Math.abs(minValue), Math.abs(maxValue)) * 0.1;
        const yDomain: [number, number] = [
            Math.floor(minValue - padding), 
            Math.ceil(maxValue + padding)    
        ];

        const revenueByService = salesInPeriod.flatMap(s => s.items).filter(i => i.type === 'SERVICE').reduce((sum, i) => sum + (i.unitPrice * i.quantity), 0);
        const revenueByProduct = salesInPeriod.flatMap(s => s.items).filter(i => i.type === 'PRODUCT').reduce((sum, i) => sum + (i.unitPrice * i.quantity), 0);

        return {
            totalRevenue, totalOperationalCosts, netProfit, totalSales: salesInPeriod.length,
            revenueBreakdown: [ { name: 'Servicios', value: revenueByService, fill: '#FFC700' }, { name: 'Productos', value: revenueByProduct, fill: '#3b82f6' }, ],
            chartData,
            yDomain, 
            salesInPeriod: salesInPeriod.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        };
    }, [sales, expenses, products, timeFilter]);


    // --- CÁLCULO MODIFICADO: Datos para el gráfico de barberos ---
    const barberServiceData = useMemo(() => {
        const BARBER_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088FE', '#00C49F', '#FFBB28', '#FF8042'];
        const statsMap = new Map<number, { name: string, count: number, total: number }>();

        financialData.salesInPeriod.forEach(sale => {
            sale.items.forEach(item => {
                if (item.type === 'SERVICE' && item.barberId) {
                    const key = item.barberId;
                    let entry = statsMap.get(key) || { name: 'Cargando...', count: 0, total: 0 };
                    if (entry.count === 0) { entry.name = barbers.find(b => b.id === key)?.name || `Barbero #${key}`; }
                    entry.count += item.quantity;
                    entry.total += (item.unitPrice * item.quantity);
                    statsMap.set(key, entry);
                }
            });
        });

        return Array.from(statsMap.values())
            .filter(d => d.total > 0)
            .map((data, index) => ({ ...data, fill: BARBER_COLORS[index % BARBER_COLORS.length] }))
            .sort((a, b) => b.total - a.total);

    }, [financialData.salesInPeriod, barbers]);

    const outstandingLoans = useMemo(() => { return expenses.filter(e => e.type === 'Préstamo' && e.status === 'Pendiente'); }, [expenses]);
    const totalOutstandingLoans = outstandingLoans.reduce((sum, loan) => sum + loan.amount, 0);

    const handleCloseSaleModal = () => { setSelectedSale(null); };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h1 className="text-3xl font-bold">Panel de Control Financiero</h1>
                <select value={timeFilter} onChange={e => setTimeFilter(e.target.value as any)} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white">
                    <option value="day">Hoy</option>
                    <option value="week">Esta Semana</option>
                    <option value="month">Este Mes</option>
                </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard title="Ingresos Brutos" value={formatCurrency(financialData.totalRevenue)} icon={<DollarSignIcon className="w-6 h-6" />} />
                <StatCard title="Costos Operativos" value={formatCurrency(financialData.totalOperationalCosts)} icon={<DollarSignIcon className="w-6 h-6" />} />
                <StatCard title="Ganancia Neta" value={formatCurrency(financialData.netProfit)} icon={<DollarSignIcon className="w-6 h-6" />} />
                <StatCard title="Ventas Realizadas" value={financialData.totalSales} icon={<ShoppingCartIcon className="w-6 h-6" />} />
                <StatCard title="Préstamos Activos" value={formatCurrency(totalOutstandingLoans)} icon={<UsersIcon className="w-6 h-6" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* --- Gráfico de Barras: Análisis Financiero --- */}
                <div className="lg:col-span-2 bg-card p-6 rounded-2xl shadow-lg border border-border">
                    <h3 className="text-xl font-semibold text-card-foreground">Análisis Financiero</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={financialData.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                            <YAxis
                                tickFormatter={(value) => `$${(value/1000)}k`}
                                fontSize={12}
                                stroke="hsl(var(--muted-foreground))"
                                domain={financialData.yDomain} 
                                allowDataOverflow={false} 
                            />
                            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                                formatter={(value: number) => formatCurrency(value)}
                                cursor={{ fill: 'hsl(var(--accent))' }}
                            />
                            <Legend />
                            <Bar dataKey="Ingresos" fill="#22c55e" />
                            <Bar dataKey="Costos" fill="#ef4444" />
                            <Bar dataKey="Préstamos" fill="#3b82f6" />
                            <Bar dataKey="Ganancia" fill="hsl(45, 93%, 47%)" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                    <h3 className="text-xl font-semibold text-center mb-4">Desglose de Ingresos</h3>
                     <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={financialData.revenueBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                                {financialData.revenueBreakdown.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                            </Pie>
                            <Tooltip formatter={(value: number) => formatCurrency(value)} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* --- Gráfico de Barras: Ingresos por Barbero --- */}
            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <h3 className="text-xl font-semibold text-card-foreground">Ingresos por Barbero (Servicios)</h3>
                {barberServiceData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={barberServiceData} margin={{ top: 20, right: 0, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                            <YAxis
                                tickFormatter={formatCurrency}
                                fontSize={12}
                                stroke="hsl(var(--muted-foreground))"
                            />
                            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                                formatter={(value: number, name, props) => {
                                    if (name === 'total') { return [formatCurrency(value), "Ingresos"]; }
                                    if (name === 'count') { return [value, "Servicios"]; }
                                    return [value, name];
                                }}
                                // @ts-ignore
                                payloadFormatter={(payload) => payload}
                                labelFormatter={(label) => <span className="font-bold">{label}</span>}
                                content={({ active, payload, label }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                            <div className="bg-card p-3 border border-border rounded-lg shadow-lg">
                                                <p className="font-bold text-card-foreground mb-2">{label}</p>
                                                <p style={{ color: data.fill }}><strong>Ingresos:</strong> {formatCurrency(data.total)}</p>
                                                <p className="text-muted-foreground"><strong>Servicios:</strong> {data.count}</p>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                                cursor={{ fill: 'hsl(var(--accent))' }}
                            />
                            <Bar dataKey="total" name="Ingresos">
                                {barberServiceData.map((entry, index) => ( <Cell key={`cell-${index}`} fill={entry.fill} /> ))}
                            </Bar>
                            <Bar dataKey="count" name="Servicios" stackId="a" fill="#ffffff" opacity={0} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="text-center text-muted-foreground p-8 h-[300px] flex items-center justify-center">
                        <p>No hay servicios facturados por barberos en este período.</p>
                    </div>
                )}
            </div>

            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <h3 className="text-xl font-semibold mb-4 flex items-center"><HistoryIcon className="w-6 h-6 mr-3"/> Préstamos Pendientes por Pagar</h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {outstandingLoans.length > 0 ? outstandingLoans.map(loan => (
                         <div key={loan.id} className="p-3 bg-accent rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-semibold text-card-foreground">{barbers.find(b => b.id === loan.barberId)?.name || 'Gasto General'}</p>
                                <p className="text-xs text-muted-foreground">{new Date(loan.date).toLocaleDateString('es-CO')}</p>
                            </div>
                            <p className="font-bold text-lg text-red-500">{formatCurrency(loan.amount)}</p>
                        </div>
                    )) : (
                        <p className="text-center text-muted-foreground p-8">No hay préstamos pendientes.</p>
                    )}
                </div>
            </div>

            {/* --- Historial de Ventas (sin cambios) --- */}
            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <h3 className="text-xl font-semibold mb-4 flex items-center">
                    <HistoryIcon className="w-6 h-6 mr-3"/> Historial de Ventas ({timeFilter === 'day' ? 'Hoy' : timeFilter === 'week' ? 'Esta Semana' : 'Este Mes'})
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {financialData.salesInPeriod.length > 0 ? financialData.salesInPeriod.map(sale => (
                        <div
                            key={sale.id}
                            onClick={() => setSelectedSale(sale)}
                            className="p-3 bg-accent rounded-lg flex justify-between items-center cursor-pointer transition-colors hover:bg-muted"
                        >
                            <div>
                                <p className="font-semibold text-card-foreground">Venta #{sale.id}</p>
                                <p className="text-xs text-muted-foreground">{new Date(sale.completedAt).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</p>
                            </div>
                            <p className="font-bold text-lg text-primary">{formatCurrency(sale.totalAmount)}</p>
                        </div>
                    )) : (
                        <p className="text-center text-muted-foreground p-8">No hay ventas completadas en este periodo.</p>
                    )}
                </div>
            </div>

            {/* --- Renderizado del Modal (sin cambios) --- */}
            <SaleDetailModal
                isOpen={!!selectedSale}
                onClose={handleCloseSaleModal}
                sale={selectedSale}
            />

        </div>
    );
};

export default Dashboard;