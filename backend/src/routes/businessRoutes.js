// backend/src/routes/businessRoutes.js

const express = require('express');
const router = express.Router();
const prisma = require('../prisma'); // <- Usamos la conexión centralizada de Prisma
const { verifyToken } = require('../middleware/authMiddleware');

// POST /api/businesses -> Crear un nuevo negocio (solo SuperAdmin)
router.post('/', verifyToken, async (req, res) => {
    if (req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ message: 'Acceso denegado.' });
    }
    const { salonName, type } = req.body;
    if (!salonName || !type) {
        return res.status(400).json({ message: 'Nombre y tipo son obligatorios.' });
    }
    try {
        const newBusiness = await prisma.business.create({
            data: {
                salonName: salonName,
                type: type,
                // Añadir valores por defecto
                themePrimaryColor: 'Pink',
                themeBackgroundColor: 'White'
            }
        });
        const formattedBusiness = {
            id: newBusiness.id,
            type: newBusiness.type,
            profile: { salonName: newBusiness.salonName, accountNumber: newBusiness.accountNumber || null },
            themeSettings: {
                primaryColor: 'Rosa', // Valor inicial por defecto
                backgroundColor: 'Blanco' // Valor inicial por defecto
            }
        };
        res.status(201).json(formattedBusiness);
    } catch (error) {
        console.error("Error al crear el negocio:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// GET /api/businesses/my-data -> Obtener todos los datos del negocio del usuario logueado
router.get('/my-data', verifyToken, async (req, res) => {
    const { businessId } = req.user;
    if (!businessId) {
        return res.status(403).json({ message: "Usuario no asignado a un negocio." });
    }
    
    console.log(`[GET /businesses/my-data] Fetching data for Business ID: ${businessId}`); // Log

    try {
        const businessData = await prisma.business.findUnique({
            where: { id: businessId },
            include: {
                subscriptions: true,
                // --- MODIFICACIÓN: Añadimos el filtro where: { isActive: true } ---
                clients: { 
                    where: { isActive: true }, 
                    orderBy: { firstName: 'asc' } 
                },
                // --- FIN DE LA MODIFICACIÓN ---
                services: { orderBy: { name: 'asc' } },
                appointments: {
                    include: {
                        client: { select: { firstName: true, lastName: true } },
                        appointmentServices: { select: { serviceId: true } }
                    },
                    orderBy: { dateTime: 'desc' }
                }
            }
        });

        if (!businessData) {
            return res.status(404).json({ message: "El negocio asignado no fue encontrado." });
        }
        
        const allPlans = await prisma.plan.findMany({ orderBy: { price: 'asc' } });
        // --- ### MODIFICACIÓN: Cargar Pagos también ### ---
        const paymentsData = await prisma.payment.findMany({ 
            where: { businessId }, 
            orderBy: { date: 'desc' } 
        });
        
        const formattedBusiness = {
            id: businessData.id,
            type: businessData.type,
            profile: { salonName: businessData.salonName, accountNumber: businessData.accountNumber },
            themeSettings: {
                primaryColor: businessData.themePrimaryColor === 'Pink' ? 'Rosa' : businessData.themePrimaryColor || 'Rosa',
                backgroundColor: businessData.themeBackgroundColor || 'Blanco'
            }
        };

        // --- ### CORRECCIÓN CRÍTICA: Añadir barberId aquí ### ---
        console.log(`[GET /businesses/my-data] Raw appointments from DB:`, businessData.appointments.map(a=>({id: a.id, barberId: a.barberId})));
        const formattedAppointments = businessData.appointments.map(a => {
            const barberIdValue = (a.barberId !== undefined && a.barberId !== null) ? Number(a.barberId) : null;
            return {
                id: a.id,
                clientId: a.clientId,
                clientFirstName: a.client.firstName,
                clientLastName: a.client.lastName,
                appointmentDate: a.dateTime.toISOString().split('T')[0],
                appointmentTime: a.dateTime.toTimeString().split(' ')[0].substring(0, 5),
                cost: a.cost !== null ? Number(a.cost) : null,
                status: a.status,
                notes: a.notes,
                extraNotes: a.extraNotes,
                extraCost: a.extraCost !== null ? Number(a.extraCost) : null,
                serviceIds: a.appointmentServices.map(s => s.serviceId),
                barberId: barberIdValue // <-- ¡ESTA LÍNEA FALTABA!
            };
        });
        console.log(`[GET /businesses/my-data] Formatted appointments being sent (checking ID 6):`, formattedAppointments.find(a => a.id === 6));
        // --- ### FIN CORRECCIÓN ### ---

        res.json({
            business: formattedBusiness,
            plans: allPlans,
            subscriptions: businessData.subscriptions,
            clients: businessData.clients,
            services: businessData.services,
            appointments: formattedAppointments,
            payments: paymentsData // <-- Enviar pagos
        });
    } catch (error) {
        console.error("----------- ERROR CRÍTICO EN /my-data -----------", error);
        res.status(500).json({ message: 'Error interno del servidor al cargar datos del negocio.' });
    }
});

// PUT /api/businesses/profile -> Actualizar el perfil del negocio
router.put('/profile', verifyToken, async (req, res) => {
    if (req.user.role === 'SuperAdmin') {
         return res.status(403).json({ message: 'Acceso denegado.' });
    }
    const { businessId } = req.user;
    const { salonName, accountNumber } = req.body;

    if (salonName === undefined && accountNumber === undefined) {
         return res.status(400).json({ message: "Se requiere al menos un campo para actualizar." });
    }

    try {
        const dataToUpdate = {}; // Objeto JS estándar
        if (salonName !== undefined) dataToUpdate.salonName = salonName;
        if (accountNumber !== undefined) dataToUpdate.accountNumber = accountNumber;

        const updatedBusiness = await prisma.business.update({
            where: { id: businessId },
            data: dataToUpdate,
            select: {
                salonName: true,
                accountNumber: true
            }
        });
        res.json(updatedBusiness);
    } catch (error) {
        console.error("Error al actualizar perfil:", error);
         if (error.code === 'P2025') {
              return res.status(404).json({ message: 'Negocio no encontrado.' });
         }
        res.status(500).json({ message: 'Error interno.' });
    }
});

// DELETE /api/businesses/:id -> Eliminar un negocio (solo SuperAdmin)
router.delete('/:id', verifyToken, async (req, res) => {
    if (req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ message: 'Acceso denegado.' });
    }
    const { id } = req.params;
    try {
        await prisma.business.delete({
            where: { id: parseInt(id) }
        });
        res.status(204).send();
    } catch (error) {
        console.error("Error al eliminar el negocio:", error);
         if (error.code === 'P2025') {
              return res.status(404).json({ message: 'Negocio no encontrado.' });
         }
         if (error.code === 'P2003') {
              return res.status(409).json({ message: 'No se puede eliminar el negocio, tiene registros asociados.' });
         }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// PUT /api/businesses/theme -> Actualizar el tema de un negocio
router.put('/theme', verifyToken, async (req, res) => {
    const businessIdToUpdate = req.user.role === 'SuperAdmin' ? req.body.businessIdForAdmin : req.user.businessId;
    const { primaryColor, backgroundColor } = req.body;

    if (!primaryColor || !backgroundColor || !businessIdToUpdate) {
        return res.status(400).json({ message: "Se requieren colores y ID de negocio." });
    }
    
    const primaryColorForDb = primaryColor === 'Rosa' ? 'Pink' : primaryColor;

    try {
        const updatedBusiness = await prisma.business.update({
            where: { id: parseInt(String(businessIdToUpdate)) }, // Asegurar número
            data: {
                themePrimaryColor: primaryColorForDb,
                themeBackgroundColor: backgroundColor,
            },
            select: {
                themePrimaryColor: true,
                themeBackgroundColor: true,
            }
        });

        const updatedTheme = {
            primaryColor: updatedBusiness.themePrimaryColor === 'Pink' ? 'Rosa' : updatedBusiness.themePrimaryColor,
            backgroundColor: updatedBusiness.themeBackgroundColor
        };
        res.json(updatedTheme);

    } catch (error) {
        console.error("Error al actualizar el tema:", error);
         if (error.code === 'P2025') {
              return res.status(404).json({ message: 'Negocio no encontrado.' });
         }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

module.exports = router;