// frontend/src/components/Settings.tsx

import React, { useState, useEffect } from 'react';
// --- MODIFICACIÓN: Importamos el tipo Barber real ---
import { Profile, Service, ThemeSettings, PrimaryColor, BackgroundColor, Barber } from '../types';
import Modal from './Modal';
import { processFileWithAI } from '../services/geminiService';
import { SettingsIcon } from './icons/SettingsIcon';
import { UsersIcon } from './icons/UsersIcon';
import { DollarSignIcon } from './icons/DollarSignIcon';
import { TrashIcon } from './icons/TrashIcon';
import { PencilIcon } from './icons/PencilIcon';
import { UploadIcon } from './icons/UploadIcon';
import { PaletteIcon } from './icons/PaletteIcon';

// --- MODIFICACIÓN: Se quitan los datos de prueba de barberos ---

interface SettingsProps {
    profile: Profile;
    theme: ThemeSettings;
    onSaveProfile: (profile: Profile) => void;
    onSaveTheme: (theme: ThemeSettings) => void;
    services: Service[];
    // --- MODIFICACIÓN: Se añaden las props para gestionar barberos ---
    barbers: Barber[];
    // --- MODIFICACIÓN: Prop actualizada para incluir comisión ---
    onCreateBarber: (barberData: { name: string, phone?: string, commissionRate?: number }) => Promise<void>;
    onUpdateBarber: (barberId: number, barberData: Partial<Barber>) => Promise<void>;
    onDeleteBarber: (barberId: number) => Promise<void>;
    onCreateService: (serviceData: Partial<Service>) => Promise<void>;
    onUpdateService: (serviceId: number, serviceData: Partial<Service>) => Promise<void>;
    onDeleteService: (serviceId: number) => Promise<void>;
    onAppointmentsImported: (data: any[]) => void;
    setIsLoading: (isLoading: boolean) => void;
}

// --- MODIFICACIÓN: Se añaden las nuevas props al componente ---
const Settings: React.FC<SettingsProps> = ({ 
    profile, theme, onSaveProfile, onSaveTheme, 
    services, onCreateService, onUpdateService, onDeleteService, 
    barbers, onCreateBarber, onUpdateBarber, onDeleteBarber,
    onAppointmentsImported, setIsLoading 
}) => {
    const [profileForm, setProfileForm] = useState<Profile>(profile);
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [serviceForm, setServiceForm] = useState({ name: '', price: '' });
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);

    // --- MODIFICACIÓN: El estado de los barberos ahora viene de las props ---
    const [isBarberModalOpen, setIsBarberModalOpen] = useState(false);
    const [newBarberName, setNewBarberName] = useState('');
    // --- MODIFICACIÓN: Nuevo estado para comisión ---
    const [newBarberCommission, setNewBarberCommission] = useState<number | string>(50); // Default 50

    useEffect(() => {
        setProfileForm(profile);
    }, [profile]);
    
    useEffect(() => {
        if (editingService) {
            setServiceForm({ name: editingService.name, price: String(editingService.price) });
        }
    }, [editingService]);
    
    const handleCloseModals = () => {
        setIsServiceModalOpen(false);
        setEditingService(null);
        setServiceForm({ name: '', price: '' });
        setIsBarberModalOpen(false);
        setNewBarberName('');
        // --- MODIFICACIÓN: Resetear comisión ---
        setNewBarberCommission(50);
    };

    // --- MODIFICACIÓN: La función ahora pasa la comisión ---
    const handleAddBarber = async () => {
        if (newBarberName.trim()) {
            await onCreateBarber({ 
                name: newBarberName.trim(),
                commissionRate: Number(newBarberCommission) || 50 // Pasa la comisión
            });
            setNewBarberName(''); // Limpiar el input
            setNewBarberCommission(50); // Resetear
        }
    };

    // --- MODIFICACIÓN: La función ahora llama al handler de App.tsx ---
    const handleDeleteBarber = (barberId: number) => {
        if (window.confirm("¿Estás seguro de que quieres eliminar este barbero?")) {
            onDeleteBarber(barberId);
        }
    };

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setProfileForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSaveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        onSaveProfile(profileForm);
    };

    const handleThemeChange = (key: keyof ThemeSettings, value: PrimaryColor | BackgroundColor) => {
        const newTheme = { ...theme, [key]: value };
        onSaveTheme(newTheme); 
    };
    
    const handleOpenCreateModal = () => {
        setEditingService(null);
        setServiceForm({ name: '', price: '' });
        setIsServiceModalOpen(true);
    };

    const handleOpenEditModal = (service: Service) => {
        setEditingService(service);
        setIsServiceModalOpen(true);
    };

    const handleServiceFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setServiceForm(prev => ({...prev, [e.target.name]: e.target.value}));
    }

    const handleSaveService = async (e: React.FormEvent) => {
        e.preventDefault();
        const serviceData = {
            name: serviceForm.name,
            price: parseFloat(serviceForm.price) || 0,
        };
        if (editingService) {
            await onUpdateService(editingService.id, serviceData);
        } else {
            await onCreateService(serviceData);
        }
        handleCloseModals();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files?.[0]) {
            const file = event.target.files[0];
            if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
                setUploadError('Formato no válido.');
                setImportFile(null);
            } else {
                setImportFile(file);
                setUploadError(null);
            }
        }
    };

    const handleImport = async () => {
        if (!importFile) return;
        setIsLoading(true);
        setIsImporting(true);
        setUploadError(null);
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const dataUrl = e.target?.result as string;
                const [, base64Data] = dataUrl.split(',');
                const mimeType = dataUrl.match(/:(.*?);/)?.[1] || importFile.type;
                const processedData = await processFileWithAI(base64Data, mimeType, services);
                onAppointmentsImported(processedData);
            } catch (error) {
                console.error("Error:", error);
                setUploadError(error instanceof Error ? error.message : "Error desconocido.");
            } finally {
                setIsLoading(false);
                setIsImporting(false);
            }
        };
        reader.onerror = () => {
            setIsLoading(false);
            setIsImporting(false);
            setUploadError("Error al leer archivo.");
        };
        reader.readAsDataURL(importFile);
    };
    
    const backgroundButtonColors: Record<string, { bg: string; text: string }> = {
        [BackgroundColor.Blanco]: { bg: '#FFFFFF', text: '#111827' },
        [BackgroundColor.Negro]: { bg: '#111827', text: '#FFFFFF' },
        [BackgroundColor.Azul]: { bg: '#172554', text: '#FFFFFF' },
    };

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold flex items-center"><SettingsIcon className="w-8 h-8 mr-3" /> Ajustes</h1>

            <form onSubmit={handleSaveProfile} className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <h3 className="text-xl font-semibold mb-4 flex items-center"><UsersIcon className="w-6 h-6 mr-3"/> Perfil del Negocio</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Nombre del Salón</label>
                        <input name="salonName" value={profileForm?.salonName || ''} onChange={handleProfileChange} className="w-full mt-1 p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Cuenta de Banco (para transferencias)</label>
                        <input name="accountNumber" value={profileForm?.accountNumber || ''} onChange={handleProfileChange} className="w-full mt-1 p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white" placeholder="Ej: Ahorros Bancolombia 123-456789-00" />
                    </div>
                    <button type="submit" className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg mt-2">Guardar Perfil</button>
                </div>
            </form>
            
            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <h3 className="text-xl font-semibold mb-4 flex items-center"><PaletteIcon className="w-6 h-6 mr-3"/> Personalización de la Apariencia</h3>
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Color de Botones (Primario)</label>
                        <div className="flex flex-wrap gap-4">
                            {Object.values(PrimaryColor).map(color => (
                                <button key={color} type="button" onClick={() => handleThemeChange('primaryColor', color)} className={`px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${theme?.primaryColor === color ? 'ring-2 ring-offset-2 ring-offset-background ring-primary' : ''}`}>
                                    <span className={`w-4 h-4 rounded-full border border-white/20`} style={{ backgroundColor: `var(--color-${color.toLowerCase()})` }}></span>
                                    <span>{color}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Color de Fondo</label>
                        <div className="flex flex-wrap gap-3">
                            {Object.keys(backgroundButtonColors).map(colorKey => {
                                const colorInfo = backgroundButtonColors[colorKey as BackgroundColor];
                                return (
                                    <button 
                                        key={colorKey} 
                                        type="button" 
                                        onClick={() => handleThemeChange('backgroundColor', colorKey as BackgroundColor)} 
                                        className={`px-4 py-2 rounded-lg font-semibold flex items-center justify-center border transition-all ${theme?.backgroundColor === colorKey ? 'ring-2 ring-offset-2 ring-offset-background ring-primary' : 'border-border'}`}
                                        style={{ backgroundColor: colorInfo.bg, color: colorInfo.text }}
                                    >
                                        {colorKey}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold flex items-center"><UsersIcon className="w-6 h-6 mr-3"/> Gestión de Barberos</h3>
                    <button onClick={() => setIsBarberModalOpen(true)} className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg">Gestionar Barberos</button>
                </div>
                <p className="text-muted-foreground">Añade, edita o elimina los barberos que trabajan en tu negocio.</p>
            </div>


            <div className="bg-card p-6 rounded-2xl shadow-lg border border-border">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold flex items-center"><DollarSignIcon className="w-6 h-6 mr-3"/> Mis Servicios</h3>
                    <button onClick={handleOpenCreateModal} className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg">Añadir Servicio</button>
                </div>
                <div className="space-y-2">
                    {services.map(service => (
                        <div key={service.id} className="flex justify-between items-center p-3 bg-accent rounded-lg">
                            <span>{service.name}</span>
                            <div className="flex items-center gap-4">
                                <span className="font-semibold">{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(Number(service.price))}</span>
                                <div className="flex gap-2">
                                    <button onClick={() => handleOpenEditModal(service)} className="p-2 text-blue-500"><PencilIcon className="w-5 h-5"/></button>
                                    <button onClick={() => onDeleteService(service.id)} className="p-2 text-red-500"><TrashIcon className="w-5 h-5"/></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <Modal isOpen={isServiceModalOpen} onClose={handleCloseModals} title={editingService ? "Editar Servicio" : "Nuevo Servicio"}>
                <form onSubmit={handleSaveService} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Nombre del Servicio</label>
                        <input name="name" value={serviceForm.name} onChange={handleServiceFormChange} required className="w-full mt-1 p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Precio (COP)</label>
                        <input type="number" name="price" value={serviceForm.price} onChange={handleServiceFormChange} required className="w-full mt-1 p-2 border border-neutral-700 rounded-lg bg-neutral-800 text-white" />
                    </div>
                    <div className="flex justify-end pt-4 space-x-4">
                        <button type="button" onClick={handleCloseModals} className="px-4 py-2 bg-muted rounded-lg">Cancelar</button>
                        <button type="submit" className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg">{editingService ? 'Guardar Cambios' : 'Crear Servicio'}</button>
                    </div>
                </form>
            </Modal>

            {/* --- MODIFICACIÓN: Modal de Barberos actualizado --- */}
            <Modal isOpen={isBarberModalOpen} onClose={handleCloseModals} title="Gestionar Barberos">
                <div className="space-y-4">
                    <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                        {/* --- MODIFICACIÓN: Se usa la lista de barberos de las props --- */}
                        {barbers.map(barber => (
                            <div key={barber.id} className="flex justify-between items-center bg-muted p-3 rounded-lg">
                                <div>
                                    <span className="text-card-foreground font-medium">{barber.name}</span>
                                    {/* --- MODIFICACIÓN: Mostrar comisión guardada --- */}
                                    <span className="text-xs text-muted-foreground ml-2">({barber.commissionRate || 50}%)</span>
                                </div>
                                <button onClick={() => handleDeleteBarber(barber.id)} className="text-red-500 hover:text-red-700">
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                                 {/* NOTA: Aquí deberías añadir un botón de "Editar" 
                                  que abra otro modal para actualizar el nombre y 
                                  la comisión llamando a 'onUpdateBarber'.
                                */}
                            </div>
                        ))}
                    </div>
                    <div className="border-t border-border pt-4">
                        <label className="block text-sm font-medium text-muted-foreground mb-1">Añadir Nuevo Barbero</label>
                        <div className="flex flex-col sm:flex-row gap-2">
                            <input 
                                type="text" 
                                value={newBarberName} 
                                onChange={(e) => setNewBarberName(e.target.value)} 
                                placeholder="Nombre completo" 
                                className="flex-grow p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white" 
                            />
                            {/* --- MODIFICACIÓN: Campo de Comisión --- */}
                            <div className="flex-shrink-0">
                                <label className="sr-only">Comisión %</label>
                                <div className="relative">
                                    <input 
                                        type="number" 
                                        value={newBarberCommission} 
                                        onChange={(e) => setNewBarberCommission(e.target.value)} 
                                        className="w-full sm:w-28 p-2 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-neutral-800 text-white pr-7" 
                                        min="0" max="100"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
                                </div>
                            </div>
                            <button onClick={handleAddBarber} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg shadow hover:bg-primary-hover">Añadir</button>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Settings;