// frontend/src/components/Appointments.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
// --- MODIFICACIÓN: Importamos Page y OpenSale ---
import { Page } from '../types';
import { OpenSale } from '../services/apiService';
import toast from 'react-hot-toast';


// --- Definiciones de Tipos y Componentes ---
// --- MODIFICACIÓN: Añadimos el estado 'Facturado' ---
export enum AppointmentStatus {
    Scheduled = 'Scheduled',
    Completed = 'Completed',
    Canceled = 'Canceled',
    PaymentPending = 'PaymentPending',
    Facturado = 'Facturado' // <-- NUEVO ESTADO
}
export interface Client { id: number; firstName: string; lastName?: string; }
export interface Service { id: number; name: string; price: number; }

export interface Barber { id: number; name: string; }
// --- MODIFICACIÓN: Eliminamos mockBarbers ---
// const mockBarbers: Barber[] = [ ... ];

export interface Appointment {
    id: number;
    clientId: number;
    barberId?: number | null; // <-- Permitimos null
    appointmentDate: string;
    appointmentTime: string;
    serviceIds?: number[];
    notes: string;
    status: string; // Puede ser 'Scheduled', 'Completed', 'Canceled', 'PaymentPending', 'Facturado'
    cost: number;
    // --- ADICIONES OPCIONALES SI EXISTEN ---
    extraNotes?: string | null;
    extraCost?: number | null;
}

const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => { if (!isOpen) return null; return ( <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 backdrop-blur-sm"> <div className="bg-card text-card-foreground rounded-2xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-border"> <div className="flex justify-between items-center p-4 border-b border-border"> <h2 className="text-xl font-bold">{title}</h2> <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-2xl">&times;</button> </div> <div className="flex-1 overflow-y-auto p-6">{children}</div> </div> </div> ); };
const createIcon = (path: React.ReactNode): React.FC<React.SVGProps<SVGSVGElement>> => ({ className = 'w-6 h-6', ...props }) => ( <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>{path}</svg> );
const PlusIcon = createIcon(<path d="M5 12h14m-7-7v14" />);
const TrashIcon = createIcon(<path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />);
const CalendarIcon = createIcon(<><rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" /></>);
const ClockIcon = createIcon(<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>);
const UserIcon = createIcon(<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>);
const SparklesIcon = createIcon(<path d="m12 3-1.9 5.8-5.8 1.9 5.8 1.9 1.9 5.8 1.9-5.8 5.8-1.9-5.8-1.9z" />);
const PencilIcon = createIcon(<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />);
const ChevronLeftIcon = createIcon(<polyline points="15 18 9 12 15 6" />);
const ChevronRightIcon = createIcon(<polyline points="9 18 15 12 9 6" />);
const SendToCheckoutIcon = createIcon(<><path d="m15 5 6 6"/><path d="M11 14h10"/><path d="M17 14v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4"/><path d="M7 14h2"/></>);
// --- Fin de Definiciones ---


interface AppointmentWithClient extends Appointment {
    clientFirstName?: string;
    clientLastName?: string;
}

interface AppointmentsProps {
    appointments: AppointmentWithClient[];
    clients: Client[];
    services: Service[];
    barbers: Barber[]; // <-- Recibe la lista real
    onCreateAppointment: (appointmentData: any) => Promise<void>;
    onDeleteAppointment: (appointmentId: number) => Promise<void>;
    onUpdateAppointment: (appointmentId: number, updatedData: any) => Promise<void>;
    onSendToCheckout: (appointment: Appointment) => void;
    onRegisterAppointmentForCheckout: (appointmentId: number) => void; // <-- *** MODIFICACIÓN: Nueva prop ***
    openSales: OpenSale[];
    onAddItemToSale: (saleId: number, data: { itemId: number, itemType: 'product' | 'service' }) => Promise<void>;
    setCurrentPage: (page: Page) => void;
}

const ClientSearch: React.FC<{ clients: Client[]; selectedClientId: string | number; onClientSelect: (clientId: string) => void; }> = ({ clients, selectedClientId, onClientSelect }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const selectedClient = clients.find(c => c.id === Number(selectedClientId));
    
    // --- MODIFICACIÓN: useEffect de ClientSearch ajustado ---
    useEffect(() => {
        if (selectedClient) {
            setSearchTerm(`${selectedClient.firstName} ${selectedClient.lastName || ''}`.trim());
        } else {
            // Si no hay cliente seleccionado Y el input no está en foco, limpiar.
            // O si el selectedClientId es explícitamente vacío (como en 'crear' o al deseleccionar)
            if (!wrapperRef.current?.contains(document.activeElement) || selectedClientId === '') {
                 setSearchTerm('');
            }
        }
    }, [selectedClient, selectedClientId]); // Depender también de selectedClientId

    const filteredClients = useMemo(() => { if (!searchTerm) return clients; return clients.filter(client => `${client.firstName} ${client.lastName || ''}`.toLowerCase().includes(searchTerm.toLowerCase())); }, [searchTerm, clients]);
    
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
                // Si cerramos dropdown y no hay cliente seleccionado, limpiar input
                if (!selectedClient) {
                    setSearchTerm('');
                }
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef, selectedClient]); // Añadir selectedClient como dependencia

    const handleSelect = (client: Client) => {
        onClientSelect(String(client.id));
        setSearchTerm(`${client.firstName} ${client.lastName || ''}`.trim()); // Establecer el término al seleccionar
        setIsDropdownOpen(false);
    };

    return (
        <div className="relative" ref={wrapperRef}>
            <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                    const newSearchTerm = e.target.value;
                    setSearchTerm(newSearchTerm);
                    setIsDropdownOpen(true);
                    // Si el término ya no coincide con el cliente seleccionado, deseleccionar
                    if (selectedClient && newSearchTerm.toLowerCase() !== `${selectedClient.firstName} ${selectedClient.lastName || ''}`.trim().toLowerCase()) {
                        onClientSelect(''); // Deselecciona
                    }
                }}
                onFocus={() => setIsDropdownOpen(true)}
                placeholder="Busca o selecciona un cliente"
                className="w-full p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white"
                required={!selectedClientId || selectedClientId === ''} // Requerido si no hay ID
            />
            {isDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {filteredClients.length > 0 ? (
                        filteredClients.map(client => (
                            <div key={client.id} onMouseDown={() => handleSelect(client)} className="p-3 hover:bg-accent cursor-pointer">
                                {client.firstName} {client.lastName}
                            </div>
                        ))
                    ) : (
                        <div className="p-3 text-muted-foreground">No se encontraron clientes.</div>
                    )}
                </div>
            )}
        </div>
    );
};

// --- MODIFICACIÓN: Quitamos el valor por defecto mockBarbers ---
const Appointments: React.FC<AppointmentsProps> = ({
    appointments, clients, services, barbers, // <-- Ya no tiene valor por defecto
    onCreateAppointment, onDeleteAppointment, onUpdateAppointment, onSendToCheckout,
    onRegisterAppointmentForCheckout, // <-- *** MODIFICACIÓN: Recibir nueva prop ***
    openSales, onAddItemToSale, setCurrentPage
}) => {
    // ... (Estados sin cambios) ...
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [viewingAppointment, setViewingAppointment] = useState<AppointmentWithClient | null>(null);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [calendarView, setCalendarView] = useState<'week' | 'month'>('week');
    const [barberFilter, setBarberFilter] = useState<string>('all');
    const [isCheckoutOptionsModalOpen, setIsCheckoutOptionsModalOpen] = useState(false);
    const [isAddToSaleModalOpen, setIsAddToSaleModalOpen] = useState(false);
    const [appointmentToCheckout, setAppointmentToCheckout] = useState<AppointmentWithClient | null>(null);
    const [formState, setFormState] = useState({ clientId: '', appointmentDate: new Date().toISOString().split('T')[0], appointmentTime: '10:00', serviceIds: [] as number[], barberId: '', notes: '', cost: 0 });
    const [editFormState, setEditFormState] = useState<any | null>(null);


    // --- MODIFICACIÓN: useEffect de editFormState corregido ---
    useEffect(() => {
        if (viewingAppointment) {
            console.log("Setting edit form state for appointment:", viewingAppointment); // Log para depurar
            setEditFormState({
                clientId: String(viewingAppointment.clientId), // Asegurar string para ClientSearch
                appointmentDate: viewingAppointment.appointmentDate.split('T')[0],
                appointmentTime: viewingAppointment.appointmentTime,
                serviceIds: viewingAppointment.serviceIds || [],
                // --- CORRECCIÓN: Manejar null/undefined explícitamente ---
                barberId: viewingAppointment.barberId != null ? String(viewingAppointment.barberId) : '', // Convertir a string para el select, o '' si es null/undefined
                notes: viewingAppointment.notes || '',
                status: viewingAppointment.status || 'Scheduled',
                // --- ADICIÓN IMPORTANTE: Incluir extraNotes y extraCost si existen ---
                // Los enviamos para que el backend "condicional" los reconozca si no cambian
                extraNotes: viewingAppointment.extraNotes || '', 
                extraCost: viewingAppointment.extraCost || 0,
            });
        } else {
            // --- CORRECCIÓN: Limpiar estado al cerrar modal ---
            setEditFormState(null);
        }
    }, [viewingAppointment]);
    // --- FIN MODIFICACIÓN ---

    const calculateCost = (selectedServiceIds: number[]) => services.filter(s => selectedServiceIds.includes(s.id)).reduce((total, service) => total + Number(service.price), 0);
    useEffect(() => { setFormState(prev => ({ ...prev, cost: calculateCost(prev.serviceIds) })); }, [formState.serviceIds, services]);
    useEffect(() => { if (editFormState) { setEditFormState((prev: any) => ({ ...prev, cost: calculateCost(prev.serviceIds) })); } }, [editFormState?.serviceIds, services]);

    // --- ### MODIFICACIÓN: Calculando filteredAppointments SIN useMemo ---
    console.log(`[RENDER] Calculando filteredAppointments. Filtro: ${barberFilter}. Total Appointments In: ${appointments.length}`); // Log principal

    let filteredAppointments: AppointmentWithClient[]; // Declaramos la variable

    if (barberFilter === 'all') {
        console.log("[RENDER] Filtro es 'all', usando todas las citas.");
        filteredAppointments = appointments; // Si el filtro es 'all', usamos todas
    } else {
        // Si el filtro NO es 'all', filtramos directamente
        console.log("[RENDER] Aplicando filtro...");
        filteredAppointments = appointments.filter(app => {
            const appBarberIdAsString = String(app.barberId);
            const filterValueAsString = String(barberFilter);
            const match = appBarberIdAsString === filterValueAsString;

            console.log(`[RENDER-FILTER] Cita ID ${app.id}: app.barberId=${app.barberId} -> "${appBarberIdAsString}" === filterValue="${filterValueAsString}" -> Match: ${match}`); // Log detallado

            return match;
        });
        console.log(`[RENDER] Appointments Out (filtrados): ${filteredAppointments.length} citas`); // Log del resultado
    }
    // --- ### FIN MODIFICACIÓN ---


    // --- useMemo para calendario (Ajustado a 7 días/columnas para semanal) ---
    // MANTENEMOS ESTE useMemo PORQUE ES PARA EL CALENDARIO, NO PARA EL FILTRO PRINCIPAL
    const { daysToRender, gridColsClass, weekDayHeaders } = useMemo(() => { const currentDate = new Date(selectedDate); if (calendarView === 'month') { const year = currentDate.getFullYear(); const month = currentDate.getMonth(); const firstDayOfMonth = new Date(year, month, 1); const lastDayOfMonth = new Date(year, month + 1, 0); const startDay = (firstDayOfMonth.getDay() === 0) ? 6 : firstDayOfMonth.getDay() - 1; const endDay = lastDayOfMonth.getDate(); const days = []; for (let i = startDay; i > 0; i--) { const day = new Date(firstDayOfMonth); day.setDate(day.getDate() - i); days.push({ date: day, isCurrentMonth: false }); } for (let i = 1; i <= endDay; i++) { days.push({ date: new Date(year, month, i), isCurrentMonth: true }); } const remaining = 42 - days.length; for (let i = 1; i <= remaining; i++) { const day = new Date(lastDayOfMonth); day.setDate(day.getDate() + i); days.push({ date: day, isCurrentMonth: false }); } return { daysToRender: days, gridColsClass: 'grid-cols-7', weekDayHeaders: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], }; } else { const startOfWeek = new Date(currentDate); startOfWeek.setDate(currentDate.getDate() - (currentDate.getDay() === 0 ? 6 : currentDate.getDay() - 1)); const calendarDays = Array.from({ length: 7 }, (_, i) => { const day = new Date(startOfWeek); day.setDate(startOfWeek.getDate() + i); return { date: day, isCurrentMonth: true }; }); return { daysToRender: calendarDays, gridColsClass: 'grid-cols-7', weekDayHeaders: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], }; } }, [selectedDate, calendarView]);

    const handlePrevPeriod = () => { setSelectedDate(current => { const newDate = new Date(current); if (calendarView === 'month') { newDate.setMonth(newDate.getMonth() - 1); } else { newDate.setDate(newDate.getDate() - 7); } return newDate; }); };
    const handleNextPeriod = () => { setSelectedDate(current => { const newDate = new Date(current); if (calendarView === 'month') { newDate.setMonth(newDate.getMonth() + 1); } else { newDate.setDate(newDate.getDate() + 7); } return newDate; }); };
    const formatTime12h = (time24h: string): string => { if (!time24h) return ''; const [h, m] = time24h.split(':'); return new Date(0, 0, 0, Number(h), Number(m)).toLocaleTimeString('es-CO', { hour: 'numeric', minute: 'numeric', hour12: true }); };

    const getStatusClasses = (status: string) => {
        const statuses: Record<string, string> = {
            [AppointmentStatus.Scheduled]: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
            [AppointmentStatus.Completed]: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
            [AppointmentStatus.Facturado]: 'bg-green-500/20 text-green-400 border-green-500/30',
            [AppointmentStatus.Canceled]: 'bg-red-600/20 text-red-400 border-red-500/30',
            [AppointmentStatus.PaymentPending]: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
        };
        return statuses[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    };

    // --- MODIFICACIÓN: handleCloseModal (asegura limpieza de viewingAppointment) ---
    const handleCloseModal = () => {
        setIsCreateModalOpen(false);
        setViewingAppointment(null); // Esto dispara el useEffect que limpia editFormState
        setIsCheckoutOptionsModalOpen(false);
        setAppointmentToCheckout(null);
        setIsAddToSaleModalOpen(false);
    };

    const handleOpenCheckoutOptions = (appointment: AppointmentWithClient) => {
        setAppointmentToCheckout(appointment);
        onRegisterAppointmentForCheckout(appointment.id); // <-- *** MODIFICACIÓN: Registrar el ID aquí ***
        setIsCheckoutOptionsModalOpen(true);
    };

    const handleCreateNewSale = () => {
        if (appointmentToCheckout) {
            onSendToCheckout(appointmentToCheckout); // Esta prop ahora SÓLO se usa para crear nueva venta
        }
        handleCloseModal();
    };

    const handleAddToOpenSale = () => {
        if (appointmentToCheckout) {
            setIsCheckoutOptionsModalOpen(false);
            setIsAddToSaleModalOpen(true);
        }
    };

    const handleSelectOpenSale = async (saleId: number) => {
        if (!appointmentToCheckout || !appointmentToCheckout.serviceIds) {
             toast.error("Error: No se encontró la cita o no tiene servicios.");
             return;
        }
        const servicesToAdd = services.filter(s => appointmentToCheckout.serviceIds?.includes(s.id));
        if (servicesToAdd.length === 0) {
            toast.error("Error: Los servicios de la cita no son válidos.");
            return;
        }
        toast.loading("Añadiendo servicios a la venta...");
        try {
            for (const service of servicesToAdd) { await onAddItemToSale(saleId, { itemId: service.id, itemType: 'service' }); }
            toast.dismiss();
            toast.success('Servicios añadidos exitosamente.');
            handleCloseModal();
            setCurrentPage(Page.PointOfSale);
        } catch (error) {
            toast.dismiss();
            toast.error(`Error al añadir servicios: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
    };

    // --- handleFormChange y handleEditFormChange (Sin cambios) ---
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };
    const handleEditFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setEditFormState((prev: any) => ({ ...prev, [name]: value }));
    };
    const handleServiceChange = (serviceId: number, isEdit = false) => { const updater = isEdit ? setEditFormState : setFormState; updater((prev: any) => ({ ...prev, serviceIds: prev.serviceIds.includes(serviceId) ? prev.serviceIds.filter((id: number) => id !== serviceId) : [...prev.serviceIds, serviceId] })); };

    // --- handleSaveAppointment y handleUpdateAppointment (Envían null si barberId está vacío) ---
    const handleSaveAppointment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.clientId) { alert("Por favor, selecciona un cliente."); return; }
        const dataToSend = {
            ...formState,
            clientId: parseInt(formState.clientId),
            barberId: formState.barberId !== '' ? parseInt(formState.barberId) : null 
        };
        console.log("Saving new appointment:", dataToSend); // Log
        await onCreateAppointment(dataToSend);
        handleCloseModal();
    };
    const handleUpdateAppointment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editFormState || !editFormState.clientId) { alert("Por favor, selecciona un cliente."); return; }
        if (viewingAppointment) {
            const dataToSend = {
                ...editFormState,
                clientId: parseInt(editFormState.clientId),
                barberId: editFormState.barberId !== '' ? parseInt(editFormState.barberId) : null 
            };
            // No necesitamos enviar 'cost' desde aquí si no ha cambiado
            // El backend lo recalcula si serviceIds o extraCost cambian.
            delete dataToSend.cost; 

            console.log("Updating appointment:", viewingAppointment.id, dataToSend); // Log
            await onUpdateAppointment(viewingAppointment.id, dataToSend);
            handleCloseModal();
        }
    };

    const handleDeleteFromModal = () => { if (viewingAppointment && window.confirm('¿Eliminar cita?')) { onDeleteAppointment(viewingAppointment.id); handleCloseModal(); } };
    
    // --- ### MODIFICACIÓN: filterAndSortAppointments usa la variable calculada sin useMemo ### ---
    const filterAndSortAppointments = (date: Date) => {
        // Usa la variable 'filteredAppointments' que se calcula directamente en cada render
        return filteredAppointments
            .filter(app => app.appointmentDate?.split('T')[0] === date.toISOString().split('T')[0])
            .sort((a, b) => (a.appointmentTime || '').localeCompare(b.appointmentTime || ''));
    };
    // --- ### FIN MODIFICACIÓN ### ---
    const selectedDayAppointments = filterAndSortAppointments(selectedDate);

    // --- ### INICIO RENDER JSX ### ---
    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    <h1 className="text-3xl font-bold">Agenda de Citas</h1>
                    <select value={barberFilter} onChange={(e) => setBarberFilter(e.target.value)} className="p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white text-sm">
                        <option value="all">Todos los Barberos</option>
                        {/* Usamos la prop barbers real */}
                        {barbers.map(barber => ( <option key={barber.id} value={barber.id}>{barber.name}</option> ))}
                    </select>
                </div>
                <button onClick={() => setIsCreateModalOpen(true)} className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg shadow hover:bg-primary/90 flex items-center w-full sm:w-auto justify-center"> <PlusIcon className="w-5 h-5 mr-2" /> Agendar Cita </button>
            </div>

            <div className="bg-card p-4 md:p-6 rounded-2xl shadow-lg border border-border">
                <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
                    <div className="flex items-center gap-4">
                        <button onClick={handlePrevPeriod} className="p-2 rounded-md hover:bg-accent"><ChevronLeftIcon className="w-5 h-5" /></button>
                        <h3 className="text-xl font-semibold text-card-foreground text-center">
                           {selectedDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())}
                        </h3>
                        <button onClick={handleNextPeriod} className="p-2 rounded-md hover:bg-accent"><ChevronRightIcon className="w-5 h-5" /></button>
                    </div>
                    <div className="flex items-center bg-muted p-1 rounded-lg">
                         <button onClick={() => setCalendarView('week')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${calendarView === 'week' ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:bg-accent'}`}>Semanal</button>
                         <button onClick={() => setCalendarView('month')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${calendarView === 'month' ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:bg-accent'}`}>Mensual</button>
                    </div>
                </div>
                <div className={`grid ${gridColsClass} gap-2 text-center`}>
                    {weekDayHeaders.map(day => <div key={day} className="font-bold text-muted-foreground text-sm">{day}</div>)}
                    {daysToRender.map(({ date, isCurrentMonth }, index) => {
                        // Usamos filterAndSortAppointments aquí también para la vista de calendario
                        const dayAppointments = filterAndSortAppointments(date);
                        const isSelected = date.toDateString() === selectedDate.toDateString();
                        return (
                            <div key={index} onClick={() => setSelectedDate(date)} className={`border rounded-lg cursor-pointer transition-all duration-200 flex flex-col items-start p-2 min-h-[100px] ${isCurrentMonth ? 'bg-transparent' : 'bg-muted/50'} ${isSelected ? 'ring-2 ring-primary bg-primary/10' : 'hover:bg-accent border-border'}`}>
                                <div className={`font-bold text-sm self-end ${isSelected ? 'text-primary' : isCurrentMonth ? 'text-foreground' : 'text-muted-foreground'}`}>{date.getDate()}</div>
                                <div className="space-y-1 w-full mt-1 overflow-y-auto">
                                    {dayAppointments.slice(0, 2).map(app => (
                                        <div key={app.id} className="bg-primary/80 text-primary-foreground text-xs rounded p-1 text-left truncate cursor-pointer" onClick={(e) => { e.stopPropagation(); setViewingAppointment(app); }}>
                                            <span>{formatTime12h(app.appointmentTime)}</span> - <span>{app.clientFirstName}</span>
                                        </div>
                                    ))}
                                    {dayAppointments.length > 2 && <div className="text-xs text-muted-foreground text-center">...{dayAppointments.length - 2} más</div>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* --- Listado de Citas del Día --- */}
            <div className="space-y-4">
                 <h3 className="text-2xl font-bold text-card-foreground">
                    Citas para el {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                {/* Usamos selectedDayAppointments que ya está filtrado por fecha Y por barbero */}
                {selectedDayAppointments.length > 0 ? (
                    selectedDayAppointments.map(app => {
                        const appServices = services.filter(s => app.serviceIds?.includes(s.id));

                        // Buscamos el nombre del barbero (esta lógica sigue siendo útil aquí)
                        const barberIdAsNumber = app.barberId != null ? Number(app.barberId) : null;
                        let foundBarber: Barber | undefined = undefined;
                        if (barberIdAsNumber !== null && Array.isArray(barbers)) {
                            foundBarber = barbers.find(b => b.id === barberIdAsNumber);
                        }
                        const barberName = foundBarber?.name;

                        const canCheckout = app.status === AppointmentStatus.Completed;

                        return (
                            <div key={app.id} className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
                                <div className="p-4 flex flex-col sm:flex-row gap-4">
                                    <div className="flex sm:flex-col items-center sm:justify-center sm:w-28 text-center border-b sm:border-b-0 sm:border-r border-border pb-3 sm:pb-0 sm:pr-4">
                                        <ClockIcon className="w-6 h-6 sm:w-8 sm:h-8 text-primary mb-0 sm:mb-1 mr-2 sm:mr-0"/>
                                        <span className="font-bold text-lg text-primary">{formatTime12h(app.appointmentTime)}</span>
                                    </div>
                                    <div className="flex-grow space-y-3">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-bold text-lg text-card-foreground">{app.clientFirstName} {app.clientLastName}</p>
                                                {/* Muestra el nombre si se encontró */}
                                                {barberName && <p className="text-sm text-muted-foreground -mt-1">Barbero: {barberName}</p>}
                                                {/* Muestra mensaje si hay ID pero no se encontró */}
                                                {!barberName && app.barberId != null && <p className="text-sm text-red-500 -mt-1">Barbero ID: {app.barberId} (No encontrado)</p>}
                                            </div>
                                            <div className="text-right">
                                                <div className={`text-xs font-bold py-1 px-3 rounded-full border ${getStatusClasses(app.status)}`}>{app.status === 'Facturado' ? 'Facturado' : app.status}</div>
                                                <button onClick={() => setViewingAppointment(app)} className="mt-2 bg-accent text-accent-foreground p-2 rounded-full hover:bg-primary hover:text-primary-foreground transition-colors">
                                                    <PencilIcon className="w-5 h-5"/>
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-sm text-muted-foreground flex items-center"><SparklesIcon className="w-4 h-4 mr-2"/>Servicios</p>
                                            <ul className="text-sm text-card-foreground list-disc list-inside">
                                                {appServices.map(s => <li key={s.id}>{s.name}</li>)}
                                            </ul>
                                        </div>
                                    </div>
                                    <div className="flex sm:flex-col justify-between items-end sm:items-center sm:w-32 pt-3 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-border">
                                        <div className="text-center">
                                            <p className="text-sm text-muted-foreground">Costo Total</p>
                                            <p className="font-bold text-xl text-primary">{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(app.cost)}</p>
                                        </div>
                                        <button
                                            onClick={() => handleOpenCheckoutOptions(app)}
                                            className="mt-2 w-full bg-green-500 text-white font-bold py-2 px-3 rounded-lg shadow hover:bg-green-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                            disabled={!canCheckout}
                                            title={!canCheckout ? (app.status === AppointmentStatus.Facturado ? 'Esta cita ya fue facturada' : 'Marca la cita como Completada para poder cobrarla') : 'Enviar a cobro'}
                                        >
                                            <SendToCheckoutIcon className="w-5 h-5" /> Cobrar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="text-center text-muted-foreground py-12 bg-card rounded-2xl border border-border">
                        <CalendarIcon className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50"/>
                        <p className="font-semibold">No hay citas programadas para este día.</p>
                    </div>
                )}
            </div>

            {/* --- Modales (Sin cambios internos) --- */}
            <Modal isOpen={isCreateModalOpen} onClose={handleCloseModal} title="Agendar Nueva Cita">
                <form onSubmit={handleSaveAppointment} className="space-y-4">
                    <div> <label className="block text-sm font-medium mb-1">Cliente</label> <ClientSearch clients={clients} selectedClientId={formState.clientId} onClientSelect={(clientId) => setFormState(prev => ({ ...prev, clientId }))}/> </div>
                    <div> <label className="block text-sm font-medium mb-1">Asignar a Barbero</label> <select name="barberId" value={formState.barberId} onChange={handleFormChange} className="w-full p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white"> <option value="">Sin asignar</option> {barbers.map(barber => ( <option key={barber.id} value={barber.id}>{barber.name}</option> ))} </select> </div>
                    <div> <label className="block text-sm font-medium mb-1">Servicios</label> <div className="max-h-40 overflow-y-auto p-2 border border-border rounded-lg space-y-2 bg-input" style={{ backgroundColor: 'hsl(var(--input))' }}> {services.map(service => ( <label key={service.id} className="flex items-center space-x-2 text-foreground"> <input type="checkbox" checked={formState.serviceIds.includes(service.id)} onChange={() => handleServiceChange(service.id, false)} className="form-checkbox h-4 w-4 text-primary rounded bg-card focus:ring-primary" /> <span>{service.name}</span> </label> ))} </div> </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> <div> <label className="block text-sm font-medium mb-1">Fecha</label> <input name="appointmentDate" type="date" value={formState.appointmentDate} onChange={handleFormChange} required className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/> </div> <div> <label className="block text-sm font-medium mb-1">Hora</label> <input name="appointmentTime" type="time" value={formState.appointmentTime} onChange={handleFormChange} required className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/> </div> </div>
                    <textarea name="notes" value={formState.notes} onChange={handleFormChange} placeholder="Notas (opcional)" className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/>
                    <div className="flex justify-end pt-2 space-x-4"> <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button> <button type="submit" className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg hover:bg-primary/90">Guardar Cita</button> </div>
                </form>
            </Modal>

            <Modal isOpen={!!viewingAppointment} onClose={handleCloseModal} title="Editar Cita">
                {viewingAppointment && editFormState && (
                    <form onSubmit={handleUpdateAppointment} className="space-y-4">
                        <div> <label className="block text-sm font-medium mb-1">Cliente</label> <ClientSearch clients={clients} selectedClientId={editFormState.clientId} onClientSelect={(clientId) => setEditFormState((prev: any) => ({ ...prev, clientId: clientId }))}/> </div>
                        <div> <label className="block text-sm font-medium mb-1">Asignar a Barbero</label> <select name="barberId" value={editFormState.barberId} onChange={handleEditFormChange} className="w-full p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white"> <option value="">Sin asignar</option> {barbers.map(barber => ( <option key={barber.id} value={barber.id}>{barber.name}</option> ))} </select> </div>
                        <div> <label className="block text-sm font-medium mb-1">Servicios</label> <div className="max-h-40 overflow-y-auto p-2 border border-border rounded-lg space-y-2 bg-input" style={{ backgroundColor: 'hsl(var(--input))' }}> {services.map(service => ( <label key={service.id} className="flex items-center space-x-2 text-foreground"> <input type="checkbox" checked={editFormState.serviceIds.includes(service.id)} onChange={() => handleServiceChange(service.id, true)} className="form-checkbox h-4 w-4 text-primary rounded bg-card focus:ring-primary"/> <span>{service.name}</span> </label> ))} </div> </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> <div> <label className="block text-sm font-medium mb-1">Fecha</label> <input name="appointmentDate" type="date" value={editFormState.appointmentDate} onChange={handleEditFormChange} required className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/> </div> <div> <label className="block text-sm font-medium mb-1">Hora</label> <input name="appointmentTime" type="time" value={editFormState.appointmentTime} onChange={handleEditFormChange} required className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/> </div> </div>
                        <div> <label className="block text-sm font-medium mb-1">Estado</label> <select name="status" value={editFormState.status} onChange={handleEditFormChange} className={`w-full p-2 border rounded-lg font-semibold ${getStatusClasses(editFormState.status)}`}> <option value={AppointmentStatus.Scheduled} style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>Agendada</option> <option value={AppointmentStatus.Completed} style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>Completada</option> <option value={AppointmentStatus.Facturado} style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>Facturado</option> <option value={AppointmentStatus.Canceled} style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>Cancelada</option> <option value={AppointmentStatus.PaymentPending} style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>Falta Pago</option> </select> </div>
                        <textarea name="notes" value={editFormState.notes} onChange={handleEditFormChange} placeholder="Notas (opcional)" className="w-full p-2 border border-border rounded-lg bg-input text-foreground" style={{ backgroundColor: 'hsl(var(--input))' }}/>
                        <div className="flex justify-between items-center pt-4"> <button type="button" onClick={handleDeleteFromModal} className="bg-red-600 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 hover:bg-red-700 transition-colors"> <TrashIcon className="w-5 h-5" /> Eliminar </button> <div className="flex gap-4"> <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-accent">Cancelar</button> <button type="submit" className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors">Guardar Cambios</button> </div> </div>
                    </form>
                )}
            </Modal>

            <Modal isOpen={isCheckoutOptionsModalOpen} onClose={handleCloseModal} title="Enviar Servicio a Cobro"> <div className="text-center"> <p className="text-muted-foreground mb-6">¿Qué deseas hacer con el servicio de <strong className="text-card-foreground">{appointmentToCheckout?.clientFirstName}</strong>?</p> <div className="flex flex-col sm:flex-row gap-4 justify-center"> <button onClick={handleCreateNewSale} className="flex-1 bg-primary text-primary-foreground font-bold py-3 px-6 rounded-lg shadow hover:bg-primary/90 transition-colors"> Crear Nueva Venta </button> <button onClick={handleAddToOpenSale} className="flex-1 bg-muted text-muted-foreground font-bold py-3 px-6 rounded-lg hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={openSales.length === 0}> Añadir a Venta Abierta </button> </div> {openSales.length === 0 && ( <p className="text-xs text-muted-foreground mt-3">No hay ventas abiertas para añadir este servicio.</p> )} </div> </Modal>

            <Modal isOpen={isAddToSaleModalOpen} onClose={handleCloseModal} title="Añadir a Venta Abierta"> <div className="space-y-3 max-h-60 overflow-y-auto pr-2"> {openSales.length > 0 ? openSales.map((sale) => ( <div key={sale.id} onClick={() => handleSelectOpenSale(sale.id)} className="p-4 rounded-lg cursor-pointer transition-colors bg-muted hover:bg-accent"> <div className="flex justify-between font-semibold"> <span>{sale.clientName}</span> <span>{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(sale.totalAmount)}</span> </div> <span className="text-xs text-muted-foreground">ID Venta: {sale.id}</span> </div> )) : ( <p className="text-center text-muted-foreground">No hay ventas abiertas.</p> )} </div> </Modal>

        </div>
    );
};

export default Appointments;