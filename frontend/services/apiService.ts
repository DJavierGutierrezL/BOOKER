// frontend/src/services/apiService.ts

import { RegistrationData, User, Business, Profile, Prices, ThemeSettings, SubscriptionStatus, Appointment, Client, Product, Plan, Subscription, Payment, Service, Barber, Category, Supplier, Expense } from '../types'; // <-- Asegúrate de tener Category, Supplier, Expense

// --- NUEVOS TIPOS PARA EL PUNTO DE VENTA ---
export interface OpenSale {
    id: number;
    clientName: string;
    totalAmount: number;
    // --- MODIFICACIÓN: Añadimos items opcionalmente para evitar errores si no vienen ---
    items?: SaleItemFromDB[];
}

// Tipo auxiliar para la data que viene del GET /open
export interface SaleItemFromDB {
    id: number;
    productId?: number | null;
    serviceId?: number | null;
    nameAtSale: string;
    priceAtSale: number | string;
    quantity: number;
}

export interface SaleItem {
    id: number;
    saleId: number;
    productId?: number;
    serviceId?: number;
    quantity: number;
    priceAtSale: number;
    nameAtSale: string;
}


const API_BASE_URL = import.meta.env.VITE_API_URL;

// --- fetchWithAuth (Recomendado mejorar manejo de errores como antes) ---
const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('authToken');
    const headers: HeadersInit = { 'Content-Type': 'application/json', ...options.headers };
    if (token) { headers['Authorization'] = `Bearer ${token}`; }

    try { // Añadir try...catch aquí para errores de red
        const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });

        if (!response.ok) {
            let errorData;
            try {
                errorData = await response.json();
            } catch (e) {
                 errorData = { message: `Error ${response.status}: ${response.statusText}` };
            }
            let errorMessage = errorData.message || `API request failed with status ${response.status}`;

            if (response.status === 401) errorMessage = "No autorizado. Por favor, inicia sesión de nuevo.";
            if (response.status === 403) errorMessage = "No tienes permiso para realizar esta acción.";
            if (response.status === 404) errorMessage = "Recurso no encontrado.";
            if (response.status === 409) errorMessage = errorData.message || "Conflicto de datos (ej: duplicado).";

            console.error(`API Error (${response.status}) for ${url}:`, errorMessage, errorData); // Log detallado del error
            throw new Error(errorMessage);
        }

        const contentType = response.headers.get("content-type");
        // Handle no content (204) or non-JSON responses
        if (response.status === 204 || !contentType || !contentType.includes("application/json")) {
            return { success: true }; // O null, o lo que sea apropiado
        }

        return response.json(); // Solo parsea JSON si es apropiado

    } catch (networkError) {
         console.error(`Network or Fetch Error for ${url}:`, networkError);
         // Puedes personalizar el mensaje o re-lanzar un error específico
         throw new Error(`Error de red o conexión al intentar acceder a ${url}. Verifica tu conexión o el estado del servidor.`);
    }
};

// --- AUTH ---
export const login = async (username: string, password: string): Promise<{ user: User, token: string, business: Business | null }> => {
    // Esta función NO usa fetchWithAuth (manejo de error específico)
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        if (!response.ok) {
            let errorData;
            try {
                errorData = await response.json();
            } catch(e) {
                errorData = { message: `Error ${response.status}: ${response.statusText}` };
            }
            throw new Error(errorData.message || 'Login request failed');
        }
        return response.json();
    } catch (error) {
        console.error("Login Error:", error);
        throw error; // Re-lanzar para que el componente lo maneje
    }
};

export const verifyToken = async (): Promise<{ user: User }> => {
    return fetchWithAuth('/auth/me');
};


// --- DATA FETCHING ---
export const getSuperAdminDashboardData = async (): Promise<{ businesses: Business[], users: User[], plans: Plan[], subscriptions: Subscription[], payments: Payment[] }> => {
    return fetchWithAuth('/admin/dashboard');
};

// --- ### MODIFICACIÓN: Añadido console.log ### ---
export const getBusinessData = async (): Promise<{
    business: Business,
    clients: Client[],
    services: Service[],
    // ASEGÚRATE que el tipo Appointment aquí incluya barberId opcional
    appointments: Appointment[],
    plans: Plan[],
    subscriptions: Subscription[],
    payments: Payment[]
}> => {
    // La llamada a la API es simple, el problema puede estar en cómo
    // el backend construye la respuesta para '/businesses/my-data'
    const response = await fetchWithAuth(`/businesses/my-data`);
    // --- ### LOG AÑADIDO ### ---
    // Logueamos la respuesta COMPLETA para inspeccionarla en la consola del navegador
    console.log("[apiService] getBusinessData response raw:", response);
    // --- ### FIN LOG AÑADIDO ### ---
    return response;
};
// --- ### FIN MODIFICACIÓN ### ---


// --- DATA MUTATION ---

// Business Settings
export const updateProfile = async (profile: Profile): Promise<Profile> => {
    return fetchWithAuth(`/businesses/profile`, {
        method: 'PUT',
        body: JSON.stringify(profile)
    });
};

export const updatePrices = async (businessId: number, prices: Prices): Promise<Prices> => {
    return fetchWithAuth(`/businesses/${businessId}/prices`, { method: 'PUT', body: JSON.stringify(prices) });
};

// Subscriptions
export const updateSubscriptionStatus = async (subscriptionId: number, status: SubscriptionStatus): Promise<Subscription> => {
    return fetchWithAuth(`/subscriptions/${subscriptionId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    });
};

export const changePlan = async (businessId: number, newPlanId: number): Promise<{ updatedSubscription: Subscription, newPayment: Payment }> => {
    return fetchWithAuth(`/subscriptions/change-plan`, { method: 'POST', body: JSON.stringify({ businessId, newPlanId }) });
};

export const renewSubscription = async (businessId: number): Promise<{ updatedSubscription: Subscription, newPayment: Payment }> => {
    return fetchWithAuth(`/subscriptions/renew`, { method: 'POST', body: JSON.stringify({ businessId }) });
};

// Admin Actions
export const createBusiness = async (businessData: { salonName: string, type: string }): Promise<Business> => {
    return fetchWithAuth('/businesses', {
        method: 'POST',
        body: JSON.stringify(businessData),
    });
};

export const createUser = async (userData: Partial<User>): Promise<User> => {
    return fetchWithAuth('/users', {
        method: 'POST',
        body: JSON.stringify(userData),
    });
};

export const deleteUser = async (userId: number): Promise<void> => {
  return fetchWithAuth(`/users/${userId}`, {
    method: 'DELETE',
  });
};

export const createPlan = async (planData: Partial<Plan>): Promise<Plan> => {
    return fetchWithAuth('/plans', {
        method: 'POST',
        body: JSON.stringify(planData),
    });
};

export const assignPlanToBusiness = async (businessId: number, planId: number): Promise<Subscription> => {
    return fetchWithAuth('/subscriptions', {
        method: 'POST',
        body: JSON.stringify({ businessId, planId }),
    });
};

export const deleteBusiness = async (businessId: number): Promise<void> => {
  return fetchWithAuth(`/businesses/${businessId}`, {
    method: 'DELETE',
  });
};

// Clients
export const getClients = async (): Promise<Client[]> => {
    return fetchWithAuth('/clients');
};

export const createClient = async (clientData: Partial<Client>): Promise<Client> => {
    return fetchWithAuth('/clients', {
        method: 'POST',
        body: JSON.stringify(clientData),
    });
};

export const updateClient = async (clientId: number, clientData: Partial<Client>): Promise<Client> => {
    return fetchWithAuth(`/clients/${clientId}`, {
        method: 'PUT',
        body: JSON.stringify(clientData),
    });
};

// --- MODIFICACIÓN: Reemplazamos deleteClient por deactivateClient ---
export const deactivateClient = async (clientId: number): Promise<Client> => {
    return fetchWithAuth(`/clients/${clientId}/deactivate`, {
        method: 'PUT',
    });
};

// Services
export const getServices = async (): Promise<Service[]> => {
    return fetchWithAuth('/services');
};

export const createService = async (serviceData: Partial<Service>): Promise<Service> => {
    return fetchWithAuth('/services', {
        method: 'POST',
        body: JSON.stringify(serviceData),
    });
};

export const updateService = async (id: number, data: Partial<Service>): Promise<Service> => {
    return fetchWithAuth(`/services/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
};

export const deleteService = async (id: number): Promise<void> => {
    return fetchWithAuth(`/services/${id}`, {
        method: 'DELETE'
    });
};

// Appointments
export const getAppointments = async (): Promise<Appointment[]> => {
    return fetchWithAuth('/appointments');
};

export const createAppointment = async (appointmentData: any): Promise<Appointment> => {
    return fetchWithAuth('/appointments', {
        method: 'POST',
        body: JSON.stringify(appointmentData),
    });
};

export const deleteAppointment = async (appointmentId: number): Promise<void> => {
    return fetchWithAuth(`/appointments/${appointmentId}`, {
        method: 'DELETE',
    });
};

export const updateAppointment = async (appointmentId: number, appointmentData: any): Promise<any> => {
    return fetchWithAuth(`/appointments/${appointmentId}`, {
        method: 'PUT',
        body: JSON.stringify(appointmentData),
    });
};

// Theme & AI
export const updateThemeSettings = async (settings: ThemeSettings): Promise<ThemeSettings> => {
    return fetchWithAuth(`/businesses/theme`, {
        method: 'PUT',
        body: JSON.stringify(settings)
    });
};

export const generateAiMessage = async (clientId: number, messageType: string, businessName: string): Promise<{ generatedMessage: string }> => {
    return fetchWithAuth('/ai/generate-message', {
        method: 'POST',
        body: JSON.stringify({ clientId, messageType, businessName }),
    });
};


// --- INVENTARIO Y GASTOS ---
export const getProducts = async (): Promise<Product[]> => {
    return fetchWithAuth('/inventory/products');
};

export const createProduct = async (productData: Omit<Product, 'id' | 'businessId'>): Promise<Product> => {
    return fetchWithAuth('/inventory/products', {
        method: 'POST',
        body: JSON.stringify(productData),
    });
};

export const updateProduct = async (productId: number, productData: Partial<Product>): Promise<Product> => {
    return fetchWithAuth(`/inventory/products/${productId}`, {
        method: 'PUT',
        body: JSON.stringify(productData),
    });
};

export const deleteProduct = async (productId: number): Promise<void> => {
    return fetchWithAuth(`/inventory/products/${productId}`, {
        method: 'DELETE',
    });
};

export const updateProductStock = async (productId: number, adjustment: number): Promise<Product> => {
    return fetchWithAuth(`/inventory/products/${productId}/stock`, {
        method: 'PUT',
        body: JSON.stringify({ adjustment }),
    });
};

export const getExpenses = async (): Promise<Expense[]> => { // <-- Tipo Expense
    return fetchWithAuth('/inventory/expenses');
};

export const createExpense = async (expenseData: Partial<Expense>): Promise<Expense> => { // <-- Tipo Expense
    return fetchWithAuth('/inventory/expenses', {
        method: 'POST',
        body: JSON.stringify(expenseData),
    });
};

export const updateExpenseStatus = async (expenseId: number, status: 'Pagado'): Promise<Expense> => {
    return fetchWithAuth(`/inventory/expenses/${expenseId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
    });
};

export const deleteExpense = async (expenseId: number): Promise<void> => {
    return fetchWithAuth(`/inventory/expenses/${expenseId}`, {
        method: 'DELETE',
    });
};

// --- ### NUEVA FUNCIÓN: Actualizar estado de MÚLTIPLES gastos ### ---
export const updateMultipleExpensesStatus = async (ids: number[], status: 'Pagado'): Promise<{ message: string }> => {
    return fetchWithAuth('/inventory/expenses/batch-status', {
        method: 'PUT',
        body: JSON.stringify({ ids, status }),
    });
};
// --- ### FIN NUEVA FUNCIÓN ### ---

// Categories
export const getCategories = async (): Promise<Category[]> => {
    return fetchWithAuth('/inventory/categories');
};
export const createCategory = async (data: { name: string }): Promise<Category> => {
    return fetchWithAuth('/inventory/categories', { method: 'POST', body: JSON.stringify(data) });
};
export const deleteCategory = async (id: number): Promise<void> => {
    return fetchWithAuth(`/inventory/categories/${id}`, { method: 'DELETE' });
};

// Suppliers
export const getSuppliers = async (): Promise<Supplier[]> => {
    return fetchWithAuth('/inventory/suppliers');
};
export const createSupplier = async (data: { name: string }): Promise<Supplier> => {
    return fetchWithAuth('/inventory/suppliers', { method: 'POST', body: JSON.stringify(data) });
};
export const deleteSupplier = async (id: number): Promise<void> => {
    // CORREGIDO: Ruta completa
    return fetchWithAuth(`/inventory/suppliers/${id}`, { method: 'DELETE' });
};


// --- BARBERS ---
export const getBarbers = async (): Promise<Barber[]> => {
    return fetchWithAuth('/barbers');
};

export const createBarber = async (barberData: { name: string, phone?: string, commissionRate?: number }): Promise<Barber> => {
    return fetchWithAuth('/barbers', {
        method: 'POST',
        body: JSON.stringify(barberData),
    });
};

export const updateBarber = async (barberId: number, barberData: Partial<Barber>): Promise<Barber> => {
    return fetchWithAuth(`/barbers/${barberId}`, {
        method: 'PUT',
        body: JSON.stringify(barberData),
    });
};

export const deleteBarber = async (barberId: number): Promise<void> => {
    return fetchWithAuth(`/barbers/${barberId}`, {
        method: 'DELETE',
    });
};


// --- POINT OF SALE (SALES) ---
export const getOpenSales = async (): Promise<OpenSale[]> => {
    return fetchWithAuth('/sales/open');
};

export const createSale = async (data: { clientId?: number, barberId?: number }): Promise<{ id: number, clientId: number }> => {
    return fetchWithAuth('/sales', {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const addItemToSale = async (saleId: number, data: { itemId: number, itemType: 'product' | 'service' }): Promise<SaleItem> => {
    return fetchWithAuth(`/sales/${saleId}/items`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const removeItemFromSale = async (saleItemId: number): Promise<void> => {
    return fetchWithAuth(`/sales/items/${saleItemId}`, {
        method: 'DELETE',
    });
};

export const updateSaleStatus = async (saleId: number, status: 'PAID' | 'CANCELLED'): Promise<void> => {
    return fetchWithAuth(`/sales/${saleId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
    });
};

export const getCompletedSales = async (): Promise<any[]> => { // Debería ser Sale[]
  return fetchWithAuth('/sales/completed');
};