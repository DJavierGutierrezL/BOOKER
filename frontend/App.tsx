// frontend/src/App.tsx

import React, { useState, useEffect } from 'react';
// --- MODIFICACIÓN: Importamos Barber y los nuevos tipos para el Punto de Venta ---
// --- Añadido AppointmentWithClient ---
import { Page, Profile, Prices, Appointment, Client, Product, User, Business, UserRole, BusinessType, ThemeSettings, PrimaryColor, BackgroundColor, Plan, Subscription, Payment, SubscriptionStatus, RegistrationData, Service, Barber, Category, Supplier, Expense, AppointmentWithClient } from './types';
import * as apiService from './services/apiService';
import { OpenSale } from './services/apiService'; // Importamos el tipo OpenSale
// --- MODIFICACIÓN: Importamos el tipo Expense si no está ya en types.ts ---
// Si ya lo tienes en types.ts, puedes quitar esta línea
// interface Expense { id: number; description: string; amount: number; date: string; barberId?: number | null; type: 'Gasto' | 'Préstamo'; status?: 'Pendiente' | 'Pagado' | null; }

import toast, { Toaster } from 'react-hot-toast';

// Importamos tus componentes reales
import LandingPage from './components/LandingPage';
import Login from './components/Login';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import SubscriptionExpired from './components/SubscriptionExpired';
import Sidebar from './components/Sidebar';
import PointOfSalePage from './components/PointOfSalePage';
import Dashboard from './components/Dashboard';
import Appointments from './components/Appointments';
import Clients from './components/Clients';
import Inventory from './components/Inventory';
import Marketing from './components/Marketing';
import Settings from './components/Settings';
import SubscriptionPage from './components/SubscriptionPage';
import KandyAI from './components/KandyAI';
import { MenuIcon } from './components/icons/MenuIcon';

// --- MODIFICACIÓN: Definimos el tipo para el item pendiente que viajará entre componentes ---
type PendingItem = {
    clientId: number;
    clientName: string;
    services: { id: number; name: string; price: number }[];
    barberId?: number;
};


const generateCssVariables = (settings: ThemeSettings, mode: 'light' | 'dark'): string => {
  const primaryColors: Record<PrimaryColor, { base: string, hover: string, foreground: string }> = {
    [PrimaryColor.Rosa]: { base: '340 82% 52%', hover: '340 82% 47%', foreground: '0 0% 100%' },
    [PrimaryColor.Dorado]: { base: '45 93% 47%', hover: '45 93% 42%', foreground: '25 95% 15%' },
    [PrimaryColor.Verde]: { base: '145 63% 42%', hover: '145 63% 37%', foreground: '0 0% 100%' },
    [PrimaryColor.Rojo]: { base: '0 72% 51%', hover: '0 72% 46%', foreground: '0 0% 100%' },
    [PrimaryColor.Azul]: { base: '221 83% 53%', hover: '221 83% 48%', foreground: '0 0% 100%' },
    [PrimaryColor.Beige]: { base: '37 28% 68%', hover: '37 28% 63%', foreground: '38 33% 20%' },
  };
  const selectedPrimary = settings?.primaryColor ? primaryColors[settings.primaryColor] : primaryColors[PrimaryColor.Rosa];
  let background, foreground, card, cardForeground, muted, mutedForeground, accent, border;
  switch (settings?.backgroundColor) {
    case BackgroundColor.Negro:
      background = '0 0% 3.9%'; foreground = '0 0% 98%'; card = '0 0% 7%'; cardForeground = '0 0% 98%';
      muted = '0 0% 15%'; mutedForeground = '0 0% 63%'; accent = '0 0% 15%'; border = '0 0% 15%';
      break;
    case BackgroundColor.Azul:
      background = '222 83% 4.9%'; foreground = '210 40% 98%'; card = '222 83% 9%'; cardForeground = '210 40% 98%';
      muted = '217 33% 17%'; mutedForeground = '215 20% 65%'; accent = '217 33% 17%'; border = '217 33% 17%';
      break;
    case BackgroundColor.Blanco:
    default:
      background = '0 0% 100%'; foreground = '222 47% 11%'; card = '0 0% 100%'; cardForeground = '222 47% 11%';
      muted = '210 40% 96.1%'; mutedForeground = '215 28% 45%'; accent = '210 40% 96.1%'; border = '214 32% 91.4%';
      break;
  }
  const colorMapCss = `:root { --color-rosa: hsl(340 82% 52%); --color-dorado: hsl(45 93% 47%); --color-verde: hsl(145 63% 42%); --color-rojo: hsl(0 72% 51%); --color-azul: hsl(221 83% 53%); --color-beige: hsl(37 28% 68%); }`;
  return `${colorMapCss} :root { --background: ${background}; --foreground: ${foreground}; --card: ${card}; --card-foreground: ${cardForeground}; --muted: ${muted}; --muted-foreground: ${mutedForeground}; --accent: ${accent}; --accent-foreground: ${foreground}; --border: ${border}; --input: ${border}; --ring: ${selectedPrimary.base}; --primary: ${selectedPrimary.base}; --primary-hover: ${selectedPrimary.hover}; --primary-foreground: ${selectedPrimary.foreground}; }`;
};

const ThemeStyleProvider: React.FC<{ settings?: ThemeSettings, mode: 'light' | 'dark' }> = ({ settings, mode }) => {
    const defaultSettings: ThemeSettings = { primaryColor: PrimaryColor.Rosa, backgroundColor: BackgroundColor.Blanco };
    const cssVariables = generateCssVariables(settings || defaultSettings, mode);
    return <style>{cssVariables}</style>;
};

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  // --- Estado appointments ahora usa AppointmentWithClient para incluir nombres ---
  const [appointments, setAppointments] = useState<AppointmentWithClient[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]); // <-- Tipo Expense[]
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [openSales, setOpenSales] = useState<OpenSale[]>([]);
  const [sales, setSales] = useState<any[]>([]); // <-- Idealmente tipo CompletedSale[]
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [impersonatedBusinessId, setImpersonatedBusinessId] = useState<number | null>(null);
  const [viewState, setViewState] = useState<'landing' | 'login'>('landing');
  const [currentPage, setCurrentPage] = useState<Page>(Page.Dashboard);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pendingItemForSale, setPendingItemForSale] = useState<PendingItem | null>(null);
  const [appointmentJustCheckedOutId, setAppointmentJustCheckedOutId] = useState<number | null>(null);

  useEffect(() => {
    const checkSession = async () => {
        try {
            const data = await apiService.verifyToken();
            if (data.user) setCurrentUser(data.user);
        } catch (error) {
            localStorage.removeItem('authToken');
        } finally {
            setIsLoading(false);
        }
    };
    checkSession();
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    if (savedTheme) setTheme(savedTheme);
    else if (prefersDark) setTheme('dark');
  }, []);

  // --- ### FUNCIÓN fetchData (CON LOGS DETALLADOS) ### ---
  const fetchData = async () => {
      if (!currentUser) {
          console.log("[App.tsx] fetchData skipped (no currentUser)");
          return; // Salir si no hay usuario
      }
      console.log("[App.tsx] fetchData START for user:", currentUser.id, "Role:", currentUser.role); // Log inicio fetch
      setIsLoading(true); // Iniciar carga
      try {
          if (currentUser.role === UserRole.SuperAdmin) {
              console.log("[App.tsx] fetchData (SuperAdmin branch)");
              const data = await apiService.getSuperAdminDashboardData();
              setBusinesses(data.businesses || []);
              setUsers(data.users || []);
              setPlans(data.plans || []);
              setSubscriptions(data.subscriptions || []);
              // Limpiar estados de negocio
              setClients([]); setAppointments([]); setServices([]); setProducts([]);
              setExpenses([]); setBarbers([]); setOpenSales([]); setSales([]);
              setCategories([]); setSuppliers([]);
          } else if (currentUser.businessId) {
              console.log("[App.tsx] fetchData (Business User branch) - Business ID:", currentUser.businessId);
              console.log("[App.tsx] fetchData calling Promise.all..."); // Log antes de Promise.all

              // Hacemos las llamadas en paralelo
              const [
                  businessData, productsData, expensesData, barbersData,
                  openSalesData, categoriesData, suppliersData, completedSalesData
              ] = await Promise.all([
                  apiService.getBusinessData(),      // Llama a GET /api/businesses/my-data (que incluye appointments)
                  apiService.getProducts(),          // Llama a GET /api/inventory/products
                  apiService.getExpenses(),          // Llama a GET /api/inventory/expenses
                  apiService.getBarbers(),           // Llama a GET /api/barbers
                  apiService.getOpenSales(),         // Llama a GET /api/sales/open
                  apiService.getCategories(),        // Llama a GET /api/inventory/categories
                  apiService.getSuppliers(),         // Llama a GET /api/inventory/suppliers
                  apiService.getCompletedSales()     // Llama a GET /api/sales/completed
              ]);

              console.log("[App.tsx] fetchData Promise.all completed."); // Log después de Promise.all
              console.log("[App.tsx] fetchData - businessData received:", businessData); // Log específico para businessData

              // Procesar datos y actualizar estados
              setBusinesses(businessData.business ? [businessData.business] : []);
              const fetchedClients = businessData.clients || [];
              setClients(fetchedClients);
              setServices(businessData.services || []);
              setPlans(businessData.plans || []);
              setSubscriptions(businessData.subscriptions || []);
              setPayments(businessData.payments || []);
              setProducts(productsData || []);
              setExpenses(expensesData || []);
              setBarbers(barbersData || []);
              setOpenSales(openSalesData || []);
              setSales(completedSalesData || []);
              setCategories(categoriesData || []);
              setSuppliers(suppliersData || []);

              // --- ### PROCESAMIENTO DE CITAS (PUNTO CRÍTICO) ### ---
              const appointmentsFromApi = businessData.appointments || [];
              console.log("[App.tsx] fetchData raw appointmentsFromApi:", appointmentsFromApi); // LOG CRUDO

              // Mapeamos para añadir nombres Y asegurar barberId
              const appointmentsWithClientNames = appointmentsFromApi.map(app => {
                  // Buscar cliente
                  const client = fetchedClients.find(c => c.id === app.clientId);
                  // *** VERIFICACIÓN DEL barberId CRUDO ***
                  console.log(`[App.tsx] fetchData - Processing App ID ${app.id}, Raw barberId: ${app.barberId}, Type: ${typeof app.barberId}`);
                  // Asegurar que barberId sea número o null
                  const finalBarberId = (app.barberId !== undefined && app.barberId !== null) ? Number(app.barberId) : null;
                  return {
                      ...app,
                      clientFirstName: client?.firstName || 'Cliente',
                      clientLastName: client?.lastName || '',
                      barberId: finalBarberId // Usar valor procesado
                  };
              });
              console.log("[App.tsx] fetchData setting appointments state with:", appointmentsWithClientNames); // LOG FINAL ANTES DE SET
              setAppointments(appointmentsWithClientNames); // Actualizar estado
              // --- ### FIN PROCESAMIENTO DE CITAS ### ---

          }
      } catch (error) {
          // --- ### LOG EN CATCH ### ---
          console.error("[App.tsx] Failed to fetch data inside fetchData:", error);
          toast.error(`Error cargando datos: ${error instanceof Error ? error.message : 'Desconocido'}`);
          handleLogout(); // Cerramos sesión si falla la carga inicial
      } finally {
          setIsLoading(false);
          console.log("[App.tsx] fetchData END"); // Log fin fetch
      }
  };

  useEffect(() => {
    // Solo llama a fetchData si hay un currentUser (evita llamadas iniciales innecesarias)
    if(currentUser){
        fetchData();
    }
  }, [currentUser]); // Dependencia clave

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // --- ### NUEVA FUNCIÓN refetchAppointments (CON LOGS DETALLADOS) ### ---
  const refetchAppointments = async () => {
    if (!currentUser || currentUser.role === UserRole.SuperAdmin) {
        console.log("[App.tsx] refetchAppointments skipped.");
        return;
    }
    console.log("[App.tsx] refetchAppointments START");
    try {
        const freshAppointmentsFromApi = await apiService.getAppointments(); // API devuelve formato correcto
        console.log("[App.tsx] refetchAppointments raw data from API:", freshAppointmentsFromApi); // LOG CRUDO

        // Mapeamos para añadir nombres Y asegurar barberId
        const appointmentsWithClientNames = freshAppointmentsFromApi.map(app => {
            const client = clients?.find(c => c.id === app.clientId);
            // *** VERIFICACIÓN DEL barberId CRUDO ***
            console.log(`[App.tsx] refetchAppointments - Processing App ID ${app.id}, Raw barberId: ${app.barberId}, Type: ${typeof app.barberId}`);
             // Asegurar que barberId sea número o null
            const finalBarberId = (app.barberId !== undefined && app.barberId !== null) ? Number(app.barberId) : null;
            return {
                ...app,
                clientFirstName: client?.firstName || 'Cliente',
                clientLastName: client?.lastName || '',
                barberId: finalBarberId // Usar valor procesado
            };
        });
        console.log("[App.tsx] refetchAppointments setting appointments state with:", appointmentsWithClientNames); // LOG FINAL ANTES DE SET
        // Actualiza el estado ordenado
        setAppointments(appointmentsWithClientNames.sort((a, b) => (a.appointmentTime || '').localeCompare(b.appointmentTime || '')));
    } catch (error) {
        console.error("[App.tsx] Error refetching appointments:", error);
        toast.error("Error al refrescar las citas.");
    }
     console.log("[App.tsx] refetchAppointments END");
  };
  // --- ### FIN FUNCIÓN refetchAppointments ### ---


  // --- (handleLogin, handleLogout, etc. sin cambios) ---
  const handleLogin = async (username: string, password: string) => {
    try {
        const { user, token, business } = await apiService.login(username, password);
        localStorage.setItem('authToken', token);
        // No establecemos businesses aquí, dejamos que fetchData lo haga
        setCurrentUser(user); // Esto disparará el useEffect principal para cargar todo
        toast.success(`¡Bienvenido, ${user.username}!`);
    } catch (error) {
         toast.error(`Error al iniciar sesión: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setCurrentUser(null); // Esto también dispara fetchData (pero retornará temprano)
    setImpersonatedBusinessId(null);
    setCurrentPage(Page.Dashboard);
    setViewState('landing');
    // Limpiar estados relacionados con el negocio al cerrar sesión
    setBusinesses([]);
    setClients([]);
    setAppointments([]);
    setServices([]);
    setProducts([]);
    setExpenses([]);
    setBarbers([]);
    setOpenSales([]);
    setSales([]);
    setCategories([]);
    setSuppliers([]);
    setPlans([]);
    setSubscriptions([]);
    setPayments([]);
  };
  const handleRegister = async (data: RegistrationData) => { 
    // ... código sin cambios ... 
    try {
        await apiService.register(data);
        toast.success("¡Registro exitoso! Por favor, inicia sesión.");
        setViewState('login');
    } catch (error) {
        toast.error(`Error en el registro: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };
  const handleImpersonate = (businessId: number) => { 
    setImpersonatedBusinessId(businessId);
    setCurrentPage(Page.Dashboard); // Ir al dashboard del negocio
  };
  const handleExitImpersonation = () => setImpersonatedBusinessId(null);
  
  // --- MODIFICACIÓN: Implementamos la lógica de guardado de handleSaveThemeSettings ---
  const handleSaveThemeSettings = async (newThemeSettings: ThemeSettings) => {
      if (!currentBusiness) return;

      // Optimista: Actualiza el estado local inmediatamente
      const oldThemeSettings = currentBusiness.themeSettings;
      setBusinesses(prev => prev.map(b =>
          b.id === currentBusiness.id
          ? { ...b, themeSettings: newThemeSettings }
          : b
      ));

      // Asíncrono: Intenta guardar en la base de datos
      try {
          await apiService.updateThemeSettings(newThemeSettings);
          // toast.success('Tema guardado.'); // Opcional
      } catch (error) {
          console.error("[App.tsx] Error saving theme:", error);
          toast.error('Error al guardar el tema. Revirtiendo.');
          
          // Revertir si la API falla
          setBusinesses(prev => prev.map(b =>
              b.id === currentBusiness.id
              ? { ...b, themeSettings: oldThemeSettings } // Revertir al tema anterior
              : b
          ));
      }
  };


  // --- ### MODIFICACIÓN: Llamar a refetchAppointments ### ---
  const handleCreateAppointment = async (appointmentData: any) => {
      // Validaciones básicas en frontend (opcional, backend ya valida)
      if (!appointmentData.clientId || !appointmentData.appointmentDate || !appointmentData.appointmentTime) {
          toast.error("Cliente, fecha y hora son obligatorios.");
          return;
      }
      try {
          console.log("[App.tsx] Data received in handleCreate:", appointmentData);
          await apiService.createAppointment(appointmentData); // Espera a que la API termine
          toast.success('Cita agendada correctamente.');
          await refetchAppointments(); // Refresca la lista desde el backend
      } catch (error) {
          console.error("[App.tsx] Error creating appointment:", error);
          toast.error(`Error al agendar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };

  // --- ### MODIFICACIÓN: Llamar a refetchAppointments ### ---
  const handleUpdateAppointment = async (appointmentId: number, updatedData: any) => {
       // Validaciones básicas en frontend (opcional, backend ya valida)
       if (!updatedData.clientId || !updatedData.appointmentDate || !updatedData.appointmentTime) {
           toast.error("Cliente, fecha y hora son obligatorios al actualizar.");
           return;
       }
      try {
           console.log("[App.tsx] Data received in handleUpdate:", updatedData);
           await apiService.updateAppointment(appointmentId, updatedData); // Espera a que la API termine
           toast.success('Cita actualizada.');
           await refetchAppointments(); // Refresca la lista desde el backend
           // Ya no necesitamos actualizar el estado localmente con setAppointments aquí
      } catch (error) {
          console.error("[App.tsx] Error updating appointment:", error);
          toast.error(`Error al actualizar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };

  // --- ### MODIFICACIÓN: Llamar a refetchAppointments ### ---
  const handleDeleteAppointment = async (appointmentId: number) => {
      try {
          await apiService.deleteAppointment(appointmentId); // Espera a que la API termine
          toast.success('Cita eliminada.');
          await refetchAppointments(); // Refresca la lista desde el backend
          // Ya no necesitamos actualizar el estado localmente con setAppointments aquí
      } catch (error) {
          toast.error(`Error al eliminar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };

  // --- (Resto de handlers: handleCreateBarber, handleUpdateBarber, ..., handleSettleBarberPayment SIN CAMBIOS) ---
  // --- Nota: Idealmente, estos handlers también deberían refetchear los datos relevantes si es necesario ---
  const handleCreateBarber = async (barberData: { name: string, phone?: string }) => {
      try {
          const newBarber = await apiService.createBarber(barberData);
          setBarbers(prev => [...prev, newBarber].sort((a, b) => a.name.localeCompare(b.name)));
          toast.success('Barbero creado correctamente.');
      } catch (error) {
          toast.error(`Error al crear barbero: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };
  const handleUpdateBarber = async (barberId: number, barberData: Partial<Barber>) => {
      try {
          const updatedBarber = await apiService.updateBarber(barberId, barberData);
          setBarbers(prev => prev.map(b => b.id === barberId ? updatedBarber : b));
          toast.success('Barbero actualizado.');
      } catch (error) {
          toast.error(`Error al actualizar barbero: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };
  const handleDeleteBarber = async (barberId: number) => {
      try {
          await apiService.deleteBarber(barberId);
          setBarbers(prev => prev.filter(b => b.id !== barberId));
          toast.success('Barbero eliminado.');
          // Considerar refrescar citas si un barbero eliminado tenía citas asignadas
          // await refetchAppointments();
      } catch (error) {
          toast.error(`Error al eliminar barbero: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
  };
  const handleCreateSale = async (data: { clientId?: number, barberId?: number }): Promise<any | null> => {
      try {
          const newSale = await apiService.createSale(data);
          // Refrescamos ventas abiertas en lugar de añadir manualmente
          const updatedOpenSales = await apiService.getOpenSales();
          setOpenSales(updatedOpenSales);
          toast.success('Nueva venta iniciada.');
          return newSale; // Devolvemos el ID por si se necesita
      } catch (error) {
          toast.error(`Error al iniciar venta: ${error instanceof Error ? error.message : 'Error desconocido'}`);
          return null;
      }
  };
  const handleAddItemToSale = async (saleId: number, data: { itemId: number, itemType: 'product' | 'service' }) => {
      try {
          await apiService.addItemToSale(saleId, data);
          const updatedOpenSales = await apiService.getOpenSales(); // Refrescar
          setOpenSales(updatedOpenSales);
          if (data.itemType === 'product') {
             const updatedProducts = await apiService.getProducts();
             setProducts(updatedProducts || []);
          }
          toast.success('Item añadido.');
      } catch (error) {
          toast.error(`Error al añadir item: ${error instanceof Error ? error.message : 'Error desconocido'}`);
          throw error;
      }
  };
  const handleRemoveItemFromSale = async (saleItemId: number) => {
      try {
          const saleItemToRemove = openSales.flatMap(s => s.items || []).find(item => item.id === saleItemId);
          await apiService.removeItemFromSale(saleItemId);
          const updatedOpenSales = await apiService.getOpenSales(); // Refrescar
          setOpenSales(updatedOpenSales);
          if (saleItemToRemove?.productId) {
             const updatedProducts = await apiService.getProducts();
             setProducts(updatedProducts || []);
          }
          toast.success('Item eliminado.');
      } catch (error) {
          toast.error(`Error al eliminar item: ${error instanceof Error ? error.message : 'Error desconocido'}`);
          throw error;
      }
  };
  const handleCancelSale = async (saleId: number) => {
      try {
          const saleToCancel = openSales.find(s => s.id === saleId);
          const hadProducts = saleToCancel?.items?.some(item => item.productId);
          await apiService.updateSaleStatus(saleId, 'CANCELLED');
          setOpenSales(prev => prev.filter(s => s.id !== saleId)); // Optimista
          if (hadProducts) {
             const updatedProducts = await apiService.getProducts();
             setProducts(updatedProducts || []);
          }
          toast.success('Venta cancelada.');

          // --- *** MODIFICACIÓN: Limpiar el ID de la cita *** ---
          if (appointmentJustCheckedOutId !== null) {
              setAppointmentJustCheckedOutId(null);
              console.log("[App.tsx] Cleared appointmentJustCheckedOutId due to sale cancellation.");
          }
          // --- *** FIN DE MODIFICACIÓN *** ---

          return true;
      } catch (error) {
          toast.error(`Error al cancelar la venta: ${error instanceof Error ? error.message : 'Error desconocido'}`);
          // Si falló, refrescamos para asegurar consistencia
          const updatedOpenSales = await apiService.getOpenSales();
          setOpenSales(updatedOpenSales);
          throw error;
      }
  };
  const handleSaleCompleted = async (saleId: number) => {
    // Actualización optimista de UI
    setOpenSales(prev => prev.filter(s => s.id !== saleId));
    toast.success('¡Venta registrada exitosamente!');

    // Refrescar historial en segundo plano
    try {
        const completedSalesData = await apiService.getCompletedSales();
        setSales(completedSalesData || []);
    } catch (error) {
        console.error("[App.tsx] Error refreshing completed sales:", error);
        toast.error('Error al refrescar el historial de ventas.');
    }

    // Actualizar estado de la cita si venía de una
    if (appointmentJustCheckedOutId !== null) {
        // --- Usamos find en el estado actual para obtener los datos necesarios ---
        // Necesitamos una copia local para evitar problemas de closure si el estado cambia rápidamente
        const currentAppointmentId = appointmentJustCheckedOutId;
        const currentAppointments = [...appointments]; // Copia del estado actual
        const appointmentToUpdate = currentAppointments.find(app => app.id === currentAppointmentId);

        if (appointmentToUpdate) {
            // Construimos el payload solo con lo necesario para la API
            const updatePayload = {
                 clientId: appointmentToUpdate.clientId,
                 appointmentDate: appointmentToUpdate.appointmentDate,
                 appointmentTime: appointmentToUpdate.appointmentTime,
                 status: 'Facturado', // El nuevo estado
                 // Pasamos IDs existentes para que el backend los mantenga
                 serviceIds: appointmentToUpdate.serviceIds || [],
                 barberId: appointmentToUpdate.barberId, // Pasa el ID existente (puede ser null)
                 // Pasamos notas/costo existentes
                 notes: appointmentToUpdate.notes,
                 cost: appointmentToUpdate.cost,
                 extraNotes: appointmentToUpdate.extraNotes,
                 extraCost: appointmentToUpdate.extraCost
            };
            console.log("[App.tsx] Calling handleUpdateAppointment from handleSaleCompleted with payload:", updatePayload);
            // handleUpdateAppointment AHORA refrescará las citas después de actualizar
            await handleUpdateAppointment(currentAppointmentId, updatePayload); // Usar ID guardado
        } else {
             console.warn(`[App.tsx] No se encontró la cita original (ID: ${currentAppointmentId}) para actualizar su estado a Facturado.`);
             toast.warn(`No se encontró la cita ${currentAppointmentId} para marcarla como Facturada.`);
        }
        
        // --- *** MODIFICACIÓN: Limpiamos el ID aquí, después de intentar la actualización (éxito o fracaso) *** ---
        setAppointmentJustCheckedOutId(null);
    }
  };
  const handleCreateService = async (serviceData: Partial<Service>) => {
      try {
          const newService = await apiService.createService(serviceData);
          setServices(prev => [...prev, newService].sort((a,b) => a.name.localeCompare(b.name)));
          toast.success("Servicio creado.");
      } catch(error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
   };
  const handleUpdateService = async (serviceId: number, serviceData: Partial<Service>) => {
       try {
          const updatedService = await apiService.updateService(serviceId, serviceData);
          setServices(prev => prev.map(s => s.id === serviceId ? updatedService : s));
          toast.success("Servicio actualizado.");
      } catch(error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleDeleteService = async (serviceId: number) => {
       try {
          await apiService.deleteService(serviceId);
          setServices(prev => prev.filter(s => s.id !== serviceId));
          toast.success("Servicio eliminado.");
          await refetchAppointments(); // Refrescar citas si un servicio eliminado estaba en ellas
      } catch(error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleAssignPlanToBusiness = async (businessId: number, planId: number) => { /* ... */ };
  const handleUpdateSubscriptionStatus = async (subscriptionId: number, newStatus: SubscriptionStatus) => { /* ... */ };
  
  // --- MODIFICACIÓN: Implementamos la lógica de guardado de handleSaveProfile ---
  const handleSaveProfile = async (newProfile: Profile) => {
      if (!currentBusiness) return;
      
      try {
          setIsLoading(true);
          const updatedProfile = await apiService.updateProfile(newProfile);
          
          // Actualizar el estado local para reflejar el cambio
          setBusinesses(prev => prev.map(b => 
              b.id === currentBusiness.id 
              ? { ...b, profile: updatedProfile } 
              : b
          ));
          
          toast.success('Perfil actualizado correctamente.');
      } catch (error) {
          console.error("[App.tsx] Error saving profile:", error);
          toast.error(`Error al guardar: ${error instanceof Error ? error.message : 'Desconocido'}`);
      } finally {
          setIsLoading(false);
      }
  };

  const handleCreateClient = async (clientData: Partial<Client>) => {
      try {
          const newClient = await apiService.createClient(clientData);
          setClients(prev => [...prev, newClient].sort((a,b) => a.firstName.localeCompare(b.firstName)));
          toast.success("Cliente creado.");
      } catch(error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
   };
  const handleUpdateClient = async (clientId: number, clientData: Partial<Client>) => {
       try {
          const updatedClient = await apiService.updateClient(clientId, clientData);
          setClients(prev => prev.map(c => c.id === clientId ? updatedClient : c));
          toast.success("Cliente actualizado.");
          // Refrescar citas para actualizar nombres de cliente si cambiaron
          await refetchAppointments();
      } catch(error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  
  // --- MODIFICACIÓN: Reemplazamos handleDeleteClient por handleDeactivateClient ---
  const handleDeactivateClient = async (clientId: number) => {
       try {
          await apiService.deactivateClient(clientId);
          // La lógica de UI es la misma: quitarlo de la lista
          setClients(prev => prev.filter(c => c.id !== clientId));
          toast.success("Cliente desactivado.");
          // Refrescar citas para quitar las del cliente (o marcarlas, etc.)
          // Dependiendo de la lógica de negocio, quizás quieras solo refrescar la lista de clientes
          await refetchAppointments(); // Por si acaso
      } catch(error) { 
          toast.error(`Error al desactivar: ${error instanceof Error ? error.message : 'Desconocido'}`); 
      }
  };

  const handleAppointmentsImported = async (importedData: any[]) => {
      console.log("Datos importados (simulado):", importedData);
      toast.success(`${importedData.length} citas procesadas (simulación). Refrescando lista...`);
      await refetchAppointments(); // Refresca la lista completa
   };
  const handleCreateCategory = async (categoryData: { name: string }) => {
      try {
          const newCategory = await apiService.createCategory(categoryData);
          setCategories(prev => [...prev, newCategory].sort((a,b) => a.name.localeCompare(b.name)));
          toast.success("Categoría creada.");
      } catch (error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
   };
  const handleDeleteCategory = async (categoryId: number) => {
      try {
          await apiService.deleteCategory(categoryId);
          setCategories(prev => prev.filter(c => c.id !== categoryId));
          toast.success("Categoría eliminada.");
          // Opcional: Refrescar productos si la categoría se usaba?
          // const updatedProducts = await apiService.getProducts(); setProducts(updatedProducts || []);
      } catch (error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleCreateSupplier = async (supplierData: { name: string }) => {
      try {
          const newSupplier = await apiService.createSupplier(supplierData);
          setSuppliers(prev => [...prev, newSupplier].sort((a,b) => a.name.localeCompare(b.name)));
          toast.success("Proveedor creado.");
      } catch (error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleDeleteSupplier = async (supplierId: number) => {
      try {
          await apiService.deleteSupplier(supplierId);
          setSuppliers(prev => prev.filter(s => s.id !== supplierId));
          toast.success("Proveedor eliminado.");
           // Opcional: Refrescar productos si el proveedor se usaba?
          // const updatedProducts = await apiService.getProducts(); setProducts(updatedProducts || []);
      } catch (error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleCreateProduct = async (productData: Partial<Product>) => {
      let newProduct: Product | null = null;
      try {
          // Asumimos que la API devuelve todos los campos, incluido el ID
          newProduct = await apiService.createProduct(productData as any);
          if (!newProduct) {
             throw new Error("La API no devolvió un nuevo producto.");
          }
          setProducts(prev => [...prev, newProduct].sort((a,b)=>a.name.localeCompare(b.name)));
          toast.success("Producto creado.");
      } catch (error) { 
          toast.error(`Error al crear producto: ${error instanceof Error ? error.message : 'Desconocido'}`); 
          return; // Detener si falla la creación del producto
      }

      // --- INICIO DE MODIFICACIÓN: Registrar Gasto Automático ---
      try {
          // BUG CORREGIDO: Usamos los datos del formulario (productData)
          const cost = Number(productData.cost) || 0;
          // BUG CORREGIDO: Usamos la propiedad correcta 'currentStock'
          const stock = Number(productData.currentStock) || 0; 
          const totalCost = cost * stock;

          if (totalCost > 0) {
              const expenseData: Partial<Expense> = {
                  description: `Compra de inventario: ${productData.name} (${stock} uds)`,
                  amount: totalCost,
                  date: new Date().toISOString().split('T')[0], // Fecha de hoy
                  type: 'Gasto',
                  status: 'Pagado' // Asumimos que la compra se pagó
              };
              
              // Usamos el handler que ya existe para crear el gasto
              await handleCreateExpense(expenseData); 
              toast.success(`Gasto de $${new Intl.NumberFormat('es-CO').format(totalCost)} registrado por la compra.`);
          }
      } catch (expenseError) {
          console.error("Producto creado, pero falló el registro de gasto:", expenseError);
          toast.error("Producto creado, pero hubo un error al registrar el gasto de inventario.");
      }
      // --- FIN DE MODIFICACIÓN ---
  };

  const handleUpdateProduct = async (productId: number, productData: Partial<Product>): Promise<Product | null> => { 
      
      const oldProduct = products.find(p => p.id === productId);
      // BUG CORREGIDO: Usamos la propiedad correcta 'currentStock'
      const oldStock = Number(oldProduct?.currentStock) || 0; 
      
      let updatedProduct: Product | null = null;
      try {
          updatedProduct = await apiService.updateProduct(productId, productData);
          setProducts(prev => prev.map(p => p.id === productId ? updatedProduct : p));
          toast.success("Producto actualizado.");
      } catch (error) {
           toast.error(`Error al actualizar producto: ${error instanceof Error ? error.message : 'Desconocido'}`);
           return null;
       }

      if (!updatedProduct) return null;

      try {
          // BUG CORREGIDO: Usamos la propiedad correcta 'currentStock'
          const newStock = Number(productData.currentStock) || 0; 
          const stockAdded = newStock - oldStock; 

          if (stockAdded > 0) {
              // BUG CORREGIDO: Usamos 'productData' para el costo
              const cost = Number(productData.cost) || 0; 
              const totalCost = cost * stockAdded;

              if (totalCost > 0) {
                  const expenseData: Partial<Expense> = {
                      description: `Ajuste de inventario (+${stockAdded} uds): ${productData.name || oldProduct?.name}`,
                      amount: totalCost,
                      date: new Date().toISOString().split('T')[0],
                      type: 'Gasto',
                      status: 'Pagado'
                  };
                  await handleCreateExpense(expenseData);
                  toast.success(`Gasto de $${new Intl.NumberFormat('es-CO').format(totalCost)} registrado por ajuste de stock.`);
              }
          }
      } catch (expenseError) {
          console.error("Producto actualizado, pero falló el registro de gasto:", expenseError);
          toast.error("Producto actualizado, pero hubo un error al registrar el gasto de inventario.");
      }

      return updatedProduct; 
   };
   
  const handleDeleteProduct = async (productId: number) => {
      try {
          await apiService.deleteProduct(productId);
          setProducts(prev => prev.filter(p => p.id !== productId));
          toast.success("Producto eliminado.");
      } catch (error) { toast.error(`Error: ${error instanceof Error ? error.message : 'Desconocido'}`); }
  };
  const handleCreateExpense = async (expenseData: Partial<Expense>) => {
      try {
           const dataToSend = {
              description: expenseData.description!,
              amount: Number(expenseData.amount) || 0,
              date: expenseData.date!,
              type: expenseData.type!,
              barberId: expenseData.type === 'Préstamo' && expenseData.barberId ? Number(expenseData.barberId) : null,
              status: expenseData.status ? expenseData.status : (expenseData.type === 'Préstamo' ? 'Pendiente' : null)
           };
           if (!dataToSend.description || dataToSend.amount <= 0 || !dataToSend.date || !dataToSend.type) { throw new Error("Descripción, monto (>0), fecha y tipo requeridos."); }
           if (dataToSend.type === 'Préstamo' && dataToSend.barberId === null) { throw new Error("Selecciona un barbero para el préstamo."); }

          const newExpense: Expense = await apiService.createExpense(dataToSend as any);
          const expenseToAdd: Expense = { ...newExpense, amount: Number(newExpense.amount) || 0 };
          setExpenses(prev => [...prev, expenseToAdd].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
          toast.success('Registro guardado.');
      } catch (error) {
           console.error("[App.tsx] Error creating expense:", error);
           toast.error(`Error al guardar: ${error instanceof Error ? error.message : 'Error desconocido'}`, { id: 'error-saving-expense' });
           throw error; // Relanzar
      }
  };
  const handleDeleteExpense = async (expenseId: number) => {
      try {
          await apiService.deleteExpense(expenseId);
          setExpenses(prev => prev.filter(e => e.id !== expenseId));
          toast.success('Registro eliminado.');
      } catch (error) {
           console.error("[App.tsx] Error deleting expense:", error);
           toast.error(`Error al eliminar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
           throw error; // Relanzar
      }
  };
  const handleSendToCheckout = (appointment: AppointmentWithClient) => { // Usar AppointmentWithClient
    // Ya tenemos clientFirstName/LastName en appointment
    const validServiceIds = Array.isArray(appointment.serviceIds) ? appointment.serviceIds : [];
    const appointmentServices = services.filter(s => validServiceIds.includes(s.id));
     if(appointmentServices.length === 0 && validServiceIds.length > 0) {
        toast.error("Servicios de la cita no encontrados. Verifica que existan en Ajustes."); return;
    }
     if(appointmentServices.length === 0) {
        toast.error("La cita no tiene servicios válidos para cobrar."); return;
    }
    console.log("[App.tsx] Setting appointmentJustCheckedOutId:", appointment.id);
    setAppointmentJustCheckedOutId(appointment.id); // <-- Este ID se setea para el flujo "Crear Nueva Venta"
    const itemToPass: PendingItem = {
        clientId: appointment.clientId, // Usamos el ID de la cita
        clientName: `${appointment.clientFirstName} ${appointment.clientLastName || ''}`.trim(), // Usar nombres ya disponibles
        services: appointmentServices.map(s => ({ id: s.id, name: s.name, price: Number(s.price) })),
        barberId: appointment.barberId || undefined,
    };
    setPendingItemForSale(itemToPass);
    setCurrentPage(Page.PointOfSale);
  };
  const handleClearPendingItem = () => {
    setPendingItemForSale(null);
    // setAppointmentJustCheckedOutId(null); // <-- *** MODIFICACIÓN: NO BORRARLO AQUÍ ***
  };

  // --- *** MODIFICACIÓN: Nueva función para registrar la cita ANTES de elegir la acción *** ---
  const handleRegisterAppointmentForCheckout = (appointmentId: number) => {
      console.log("[App.tsx] Registering appointment for checkout:", appointmentId);
      setAppointmentJustCheckedOutId(appointmentId);
  };

  const handleSettleBarberPayment = async (settlementData: {
      description: string,
      amount: number, // NETO a pagar
      barberId: number,
      pendingLoanIds: number[]
  }) => {
      if (settlementData.amount < 0) { toast.error("El monto a liquidar no puede ser negativo."); return; }
      let settlementExpenseCreated = false;
      try {
          if (settlementData.amount > 0) {
              const expenseData: Partial<Expense> = { /* ... como antes ... */
                  description: settlementData.description,
                  amount: settlementData.amount,
                  date: new Date().toISOString().split('T')[0],
                  type: 'Gasto',
                  barberId: settlementData.barberId,
                  status: 'Pagado'
              };
              await handleCreateExpense(expenseData); // Usamos el handler existente
              settlementExpenseCreated = true;
          } else {
              toast.info(settlementData.pendingLoanIds.length === 0 ? "No se registró gasto (monto cero)." : "Monto cero o negativo. Solo se actualizarán préstamos.");
          }
           if (settlementData.pendingLoanIds.length > 0) {
             try {
                 await apiService.updateMultipleExpensesStatus(settlementData.pendingLoanIds, 'Pagado');
                 // Refrescar lista de gastos después de actualizar préstamos
                 const expensesData = await apiService.getExpenses();
                 setExpenses(expensesData || []);
                 toast.success('Préstamos asociados marcados como pagados.');
             } catch (loanError) {
                 console.error("[App.tsx] Error updating loan statuses:", loanError);
                 toast.error(`Error al actualizar préstamos: ${loanError instanceof Error ? loanError.message : 'Desconocido'}`);
                 if(settlementExpenseCreated) {
                     toast.error("¡Atención! Se registró gasto pero falló actualización de préstamos.");
                 }
             }
           }
      } catch (error) { // Error al crear el gasto de liquidación
          // El error ya se muestra en handleCreateExpense, no necesitamos otro toast aquí
      }
  };


  // --- (isLoading, !currentUser, SuperAdmin checks sin cambios) ---
  if (isLoading) { return <div className="flex items-center justify-center h-screen bg-background"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div></div>; }
  if (!currentUser) { if (viewState === 'landing') { return <LandingPage onLoginClick={() => setViewState('login')} onRegister={handleRegister} plans={plans} />; } if (viewState === 'login') { return <Login onLogin={handleLogin} theme={theme} onThemeChange={setTheme} onBackToLanding={() => setViewState('landing')} />; } return null; }
  if (currentUser.role === UserRole.SuperAdmin && !impersonatedBusinessId) { return <SuperAdminDashboard businesses={businesses} setBusinesses={setBusinesses} users={users} setUsers={setUsers} plans={plans} setPlans={setPlans} subscriptions={subscriptions} setSubscriptions={setSubscriptions} onUpdateSubscriptionStatus={handleUpdateSubscriptionStatus} onAssignPlanToBusiness={handleAssignPlanToBusiness} onLogout={handleLogout} theme={theme} onThemeChange={setTheme} onImpersonate={handleImpersonate} />; }

  // --- (currentBusiness check sin cambios, pero con logs mejorados) ---
  const businessIdToShow = currentUser.role === UserRole.SuperAdmin ? impersonatedBusinessId : currentUser.businessId;
  const currentBusiness = businesses.find(b => b.id === businessIdToShow);
  if (!currentBusiness && currentUser?.role !== UserRole.SuperAdmin) {
      console.error("No currentBusiness found for user:", currentUser);
      // Evita renderizar el error si aún está cargando
      if (isLoading) return <div>Cargando...</div>;
      return ( <div className="flex flex-col items-center justify-center h-screen bg-red-100 text-red-800 p-4 text-center"> <h2 className="text-2xl font-bold mb-4">Error de Carga</h2> <p>No se pudo cargar la información del negocio asociado ({currentUser?.businessId}). Por favor, intenta recargar la página o contacta al soporte.</p> <button onClick={handleLogout} className="mt-6 px-4 py-2 bg-red-500 text-white rounded-lg shadow hover:bg-red-600 transition-colors">Cerrar Sesión</button> </div> );
  }
  if (!currentBusiness && currentUser?.role === UserRole.SuperAdmin && impersonatedBusinessId) {
       console.error("SuperAdmin trying to impersonate non-existent business:", impersonatedBusinessId);
       return <div>Error: Negocio a impersonar no encontrado. <button onClick={handleExitImpersonation}>Salir</button></div>;
  }


  // --- (renderPage y JSX principal sin cambios) ---
   const renderPage = () => {
    // Añadimos un chequeo por si currentBusiness es null (caso SuperAdmin no impersonando)
    if (!currentBusiness && currentUser.role !== UserRole.SuperAdmin) {
       // Evita mostrar "Cargando negocio..." si ya terminó de cargar pero no encontró negocio
       return isLoading ? <div>Cargando...</div> : <div>Error: No se encontró el negocio.</div>;
    }

    switch (currentPage) {
      case Page.Dashboard:
        return <Dashboard
            appointments={appointments} clients={clients} services={services} expenses={expenses}
            sales={sales} products={products} barbers={barbers}
            // Pasamos handlers necesarios
            // onUpdateAppointment={handleUpdateAppointment} // Podría no ser necesario aquí
            // onDeleteAppointment={handleDeleteAppointment} // Podría no ser necesario aquí
            onSettleBarberPayment={handleSettleBarberPayment}
        />;
      case Page.Appointments:
        return <Appointments
            // Pasamos el estado 'appointments' que AHORA incluye nombres de cliente
            appointments={appointments} clients={clients} services={services} barbers={barbers}
            onCreateAppointment={handleCreateAppointment} onDeleteAppointment={handleDeleteAppointment}
            onUpdateAppointment={handleUpdateAppointment} 
            onSendToCheckout={handleSendToCheckout}
            onRegisterAppointmentForCheckout={handleRegisterAppointmentForCheckout} // <-- *** MODIFICACIÓN: Pasar nueva prop ***
            openSales={openSales} onAddItemToSale={handleAddItemToSale} setCurrentPage={setCurrentPage}
        />;
      case Page.PointOfSale:
        return <PointOfSalePage
            pendingItem={pendingItemForSale} onClearPendingItem={handleClearPendingItem}
            openSales={openSales} setOpenSales={setOpenSales} clients={clients} products={products}
            services={services} barbers={barbers} onCreateSale={handleCreateSale}
            onAddItemToSale={handleAddItemToSale} onSaleCompleted={handleSaleCompleted}
            onRemoveItemFromSale={handleRemoveItemFromSale}
            onCancelSale={handleCancelSale}
        />;
      case Page.Clients:
        // --- MODIFICACIÓN: Pasamos la prop onDeactivateClient ---
        return <Clients 
                    clients={clients} 
                    onCreateClient={handleCreateClient} 
                    onUpdateClient={handleUpdateClient} 
                    onDeactivateClient={handleDeactivateClient}
                />;
      case Page.Inventory:
        return <Inventory
                  products={products} expenses={expenses} barbers={barbers} categories={categories} suppliers={suppliers}
                  sales={sales}
                  onCreateProduct={handleCreateProduct} onUpdateProduct={handleUpdateProduct} onDeleteProduct={handleDeleteProduct}
                  onCreateExpense={handleCreateExpense} onDeleteExpense={handleDeleteExpense}
                  onSettleBarberPayment={handleSettleBarberPayment}
                  setProducts={setProducts} setExpenses={setExpenses} // Pasamos setters si Inventory los necesita
                  onCreateCategory={handleCreateCategory} onDeleteCategory={handleDeleteCategory}
                  onCreateSupplier={handleCreateSupplier} onDeleteSupplier={handleDeleteSupplier}
                  setCategories={setCategories} setSuppliers={setSuppliers} // Pasamos setters
               />;
      case Page.VirtualAssistant:
        if (!currentBusiness?.profile) return <div>Cargando perfil...</div>;
         // --- MODIFICACIÓN: Renderizamos Marketing en lugar de KandyAI ---
         return <Marketing 
                  clients={clients} 
                  profile={currentBusiness.profile} 
                />;
      case Page.Subscription:
        const sub = subscriptions.find(s => s.businessId === currentBusiness?.id);
        const plan = plans.find(p => p.id === sub?.planId);
        // Aseguramos pasar arrays vacíos si no hay datos
        return <SubscriptionPage business={currentBusiness} subscription={sub} plan={plan} allPlans={plans || []} paymentHistory={payments.filter(p => p.businessId === currentBusiness?.id) || []} onRenew={() => {}} onChangePlan={() => {}} />;
      case Page.Settings:
        // Aseguramos que profile y themeSettings existan ANTES de renderizar Settings
        if (!currentBusiness?.profile || !currentBusiness.themeSettings) return <div>Cargando ajustes...</div>;
        return <Settings
          profile={currentBusiness.profile} theme={currentBusiness.themeSettings} onSaveProfile={handleSaveProfile}
          onSaveTheme={handleSaveThemeSettings} services={services || []} barbers={barbers || []} // Pasar arrays vacíos si no hay datos
          onCreateBarber={handleCreateBarber} onUpdateBarber={handleUpdateBarber} onDeleteBarber={handleDeleteBarber}
          onCreateService={handleCreateService} onUpdateService={handleUpdateService} onDeleteService={handleDeleteService}
          onAppointmentsImported={handleAppointmentsImported} setIsLoading={setIsLoading}
        />;
      default:
        // Si hay currentBusiness, por defecto Dashboard, si no (SuperAdmin), un mensaje
        return currentBusiness ? <Dashboard
            appointments={appointments} clients={clients} services={services} expenses={expenses}
            sales={sales} products={products} barbers={barbers}
            onSettleBarberPayment={handleSettleBarberPayment}
        /> : <div>Panel de Super Administrador</div>; // Mensaje para SuperAdmin sin impersonar
    }
   };
   return (
    <>
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
            className: 'text-sm font-semibold',
            duration: 4000,
            style: { background: 'hsl(var(--card))', color: 'hsl(var(--card-foreground))', border: '1px solid hsl(var(--border))', },
            success: { iconTheme: { primary: 'hsl(var(--primary))', secondary: 'hsl(var(--primary-foreground))', }, },
        }}
      />
      {/* Solo aplicamos ThemeStyleProvider si hay un currentBusiness */}
      {currentBusiness && <ThemeStyleProvider settings={currentBusiness.themeSettings} mode={theme} />}
      <div className="flex h-screen font-sans bg-background text-foreground">
        {/* Renderizamos Sidebar solo si hay un usuario logueado */}
        {currentUser && (
            <Sidebar
              // Usamos optional chaining (?) por si currentBusiness es null (SuperAdmin no impersonando)
              businessName={currentBusiness?.profile?.salonName || 'Admin Panel'}
              businessType={currentBusiness?.type as BusinessType || BusinessType.Barberia} // Proporciona un default y castea
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              isSidebarOpen={isSidebarOpen}
              setIsSidebarOpen={setIsSidebarOpen}
              onLogout={handleLogout}
              isImpersonating={!!impersonatedBusinessId}
              onExitImpersonation={handleExitImpersonation}
              subscriptionEndDate={subscriptions.find(s => s.businessId === currentBusiness?.id)?.endDate}
              planName={plans.find(p => p.id === subscriptions.find(s => s.businessId === currentBusiness?.id)?.planId)?.name}
            />
        )}
        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="flex items-center justify-between p-4 bg-card/50 backdrop-blur-sm md:hidden dark:bg-card/50">
             {/* Solo mostramos el botón de menú si hay Sidebar */}
             {currentUser && <button onClick={() => setIsSidebarOpen(true)} className="text-muted-foreground hover:text-foreground"> <MenuIcon className="w-6 h-6" /> </button>}
             <h1 className="text-lg font-bold text-card-foreground">{currentPage}</h1> <div className="w-6"></div> {/* Placeholder para centrar título */}
          </header>
          {/* Aseguramos que renderPage solo se llame si hay usuario */}
          <main className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8`}> {currentUser ? renderPage() : "Cargando..."} </main>
        </div>

        {/* Renderizamos KandyAI solo si hay un negocio actual */}
        {currentBusiness && (
            <KandyAI
                appointments={appointments}
                clients={clients}
                products={products}
                services={services}
                prices={{}} // Considera si necesitas pasar precios reales aquí
            />
        )}
      </div>
    </>
  );
}; // Fin del componente App

export default App;