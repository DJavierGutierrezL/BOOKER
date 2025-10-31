// backend/src/routes/appointmentRoutes.js

const express = require('express');
const router = express.Router();
const prisma = require('../prisma');
const { verifyToken } = require('../middleware/authMiddleware');

// --- ### RUTA GET REVISADA Y REFORZADA ### ---
router.get('/', verifyToken, async (req, res) => {
    const { businessId } = req.user;
    console.log(`[GET /api/appointments] Fetching appointments for Business ID: ${businessId}`); // Log inicio

    try {
        const appointmentsFromDb = await prisma.appointment.findMany({ // Renombrado para claridad
            where: { businessId },
            include: {
                client: { select: { firstName: true, lastName: true } },
                appointmentServices: { select: { serviceId: true } }
            },
            orderBy: { dateTime: 'desc' }
        });

        console.log(`[GET /api/appointments] Data fetched from DB (raw count: ${appointmentsFromDb.length}):`);
        console.log(appointmentsFromDb.map(a => ({ id: a.id, barberId: a.barberId, clientId: a.clientId, date: a.dateTime })));

        const formattedAppointments = appointmentsFromDb.map(a => {
             const barberIdValue = (a.barberId !== undefined && a.barberId !== null) ? Number(a.barberId) : null; // Asegurar número o null
            return {
                id: a.id,
                clientId: a.clientId,
                clientFirstName: a.client?.firstName || 'Cliente',
                clientLastName: a.client?.lastName || 'General',
                appointmentDate: a.dateTime.toISOString().split('T')[0],
                appointmentTime: a.dateTime.toTimeString().split(' ')[0].substring(0, 5),
                cost: a.cost !== null ? Number(a.cost) : null,
                status: a.status,
                notes: a.notes,
                extraNotes: a.extraNotes,
                extraCost: a.extraCost !== null ? Number(a.extraCost) : null,
                serviceIds: a.appointmentServices.map(s => s.serviceId),
                barberId: barberIdValue
            };
        });

        console.log(`[GET /api/appointments] Sending formatted data to frontend (Total: ${formattedAppointments.length}).`);
        const cita6 = formattedAppointments.find(app => app.id === 6);
        if (cita6) {
            console.log(`[GET /api/appointments] Cita ID 6 specifically being sent:`, cita6);
        } else {
             console.log(`[GET /api/appointments] Cita ID 6 not found in this fetch.`);
        }
        res.json(formattedAppointments);
    } catch (error) {
        console.error("[GET /api/appointments] Error fetching appointments:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
});

// POST /api/appointments
router.post('/', verifyToken, async (req, res) => {
    const { businessId } = req.user;
    const { clientId, appointmentDate, appointmentTime, notes, serviceIds, extraNotes, extraCost, barberId } = req.body;

    console.log(`[POST /api/appointments] Recibido para Business ${businessId}:`, req.body);

    const hasServices = serviceIds && Array.isArray(serviceIds) && serviceIds.length > 0;
    const hasExtraCost = extraCost !== undefined && extraCost !== null && extraCost !== '' && parseFloat(String(extraCost)) > 0;

    if (!clientId || !appointmentDate || !appointmentTime || (!hasServices && !hasExtraCost)) {
        return res.status(400).json({ message: "Cliente, fecha, hora y al menos un servicio (o costo extra) son obligatorios." });
    }

    try {
        const services = await prisma.service.findMany({
            where: { id: { in: (serviceIds || []) }, businessId }
        });

        const calculatedServicesCost = services.reduce((sum, service) => sum + parseFloat(String(service.price)), 0);
        const calculatedExtraCost = extraCost ? parseFloat(String(extraCost)) : 0;
        const totalCost = calculatedServicesCost + calculatedExtraCost;
        const dateTime = new Date(`${appointmentDate}T${appointmentTime}`);

        const dataToCreate = {
            businessId,
            clientId: parseInt(String(clientId)),
            dateTime,
            notes,
            cost: totalCost,
            status: 'Scheduled',
            extraNotes,
            extraCost: extraCost ? parseFloat(String(extraCost)) : null,
            barberId: barberId ? parseInt(String(barberId)) : null,
            appointmentServices: { create: serviceIds ? serviceIds.map(id => ({ serviceId: id })) : [] }
        };

        console.log(`[POST /api/appointments] Enviando a Prisma (Create):`, dataToCreate);

        const newAppointment = await prisma.appointment.create({
            data: dataToCreate,
            include: {
                client: { select: { firstName: true, lastName: true } },
                appointmentServices: { select: { serviceId: true } }
            }
        });

        const responseJson = {
            id: newAppointment.id,
            clientId: newAppointment.clientId,
            clientFirstName: newAppointment.client.firstName,
            clientLastName: newAppointment.client.lastName,
            appointmentDate: newAppointment.dateTime.toISOString().split('T')[0],
            appointmentTime: newAppointment.dateTime.toTimeString().split(' ')[0].substring(0, 5),
            cost: newAppointment.cost !== null ? Number(newAppointment.cost) : null,
            status: newAppointment.status,
            notes: newAppointment.notes,
            extraNotes: newAppointment.extraNotes,
            extraCost: newAppointment.extraCost !== null ? Number(newAppointment.extraCost) : null,
            serviceIds: newAppointment.appointmentServices.map(s => s.serviceId),
            barberId: newAppointment.barberId !== null ? Number(newAppointment.barberId) : null
        };

        console.log(`[POST /api/appointments] Respuesta de Prisma y envío al cliente:`, responseJson);
        res.status(201).json(responseJson);
    } catch (error) {
        console.error("Error al crear la cita:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
});

// --- ### RUTA PUT CORREGIDA (ROBUSTA Y SIN ERRORES) ### ---
router.put('/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { businessId } = req.user;
    const body = req.body;

    console.log(`[PUT /api/appointments/${id}] Recibido:`, body);
    console.log(`[PUT /api/appointments/${id}] barberId: ${body.barberId} (tipo: ${typeof body.barberId})`);

    // Validación base
    if (!body.clientId || !body.appointmentDate || !body.appointmentTime) {
         return res.status(400).json({ message: "Cliente, fecha y hora son obligatorios." });
    }

    try {
        // Objeto para acumular los datos a actualizar en Prisma
        const dataToUpdate = {}; // Objeto JS estándar

        // --- Actualizar campos obligatorios siempre ---
        dataToUpdate.clientId = parseInt(String(body.clientId));
        dataToUpdate.dateTime = new Date(`${body.appointmentDate}T${body.appointmentTime}`);

        // --- Actualizar campos opcionales solo si vienen en el body ---
        if (body.status !== undefined) dataToUpdate.status = body.status;
        if (body.notes !== undefined) dataToUpdate.notes = body.notes;
        if (body.extraNotes !== undefined) dataToUpdate.extraNotes = body.extraNotes;

        // Lógica explícita para barberId
        if (body.barberId !== undefined) {
            dataToUpdate.barberId = body.barberId ? parseInt(String(body.barberId)) : null; // null para desasignar
        }

        // Lógica explícita para extraCost
        if (body.extraCost !== undefined) {
            dataToUpdate.extraCost = (body.extraCost !== null && body.extraCost !== '') ? parseFloat(String(body.extraCost)) : null; // null si es vacío o null
        }

        // --- Lógica para recalcular Costo (solo si es necesario) ---
        let recalculateCost = false;
        let servicesCost = 0;
        let currentExtraCost = 0;

        if (body.serviceIds !== undefined) { // Si la lista de servicios cambió...
            recalculateCost = true;
            const services = await prisma.service.findMany({
                where: { id: { in: body.serviceIds || [] }, businessId }
            });
            servicesCost = services.reduce((sum, service) => sum + parseFloat(String(service.price)), 0);

            // Determinar qué extraCost usar para el recálculo
            if (body.extraCost !== undefined) {
                currentExtraCost = dataToUpdate.extraCost !== null ? dataToUpdate.extraCost : 0; // Usar el extraCost recién procesado
            } else {
                 // Si extraCost no vino, usar el que está en la BD
                 const currentAppointment = await prisma.appointment.findUnique({ where: { id: parseInt(id), businessId }, select: { extraCost: true }});
                 currentExtraCost = (currentAppointment?.extraCost) ? parseFloat(String(currentAppointment.extraCost)) : 0;
            }
        } else if (body.extraCost !== undefined) { // Si solo cambió extraCost...
            recalculateCost = true;
            currentExtraCost = dataToUpdate.extraCost !== null ? dataToUpdate.extraCost : 0; // Usar el extraCost recién procesado
            // Necesitamos el costo de los servicios actuales
            const currentAppointment = await prisma.appointment.findUnique({
                where: { id: parseInt(id), businessId },
                select: { appointmentServices: { select: { service: { select: { price: true }}}}}
            });
            if (currentAppointment) {
                 servicesCost = currentAppointment.appointmentServices.reduce((sum, aps) => sum + parseFloat(String(aps.service.price)), 0);
            }
        }

        if (recalculateCost) {
            dataToUpdate.cost = servicesCost + currentExtraCost;
        } else if (body.cost !== undefined && body.serviceIds === undefined && body.extraCost === undefined) {
            // Permitir sobrescribir costo explícitamente solo si serviceIds y extraCost NO cambiaron
            dataToUpdate.cost = parseFloat(String(body.cost));
        }
        // Si no se cumple ninguna condición, 'cost' no se incluye en dataToUpdate y Prisma no lo toca.

        console.log(`[PUT /api/appointments/${id}] Enviando a Prisma (Update):`, dataToUpdate);

        // --- Transacción o actualización simple ---
        if (body.serviceIds !== undefined) { // Si cambiaron los servicios, usar transacción
            await prisma.$transaction([
                prisma.appointment.update({ where: { id: parseInt(id), businessId }, data: dataToUpdate }),
                prisma.appointmentService.deleteMany({ where: { appointmentId: parseInt(id) } }),
                ...(body.serviceIds.length > 0 ? [
                    prisma.appointmentService.createMany({
                        data: body.serviceIds.map(sid => ({ appointmentId: parseInt(id), serviceId: sid }))
                    })
                ] : [])
            ]);
        } else { // Si no cambiaron los servicios, actualización simple
            await prisma.appointment.update({ where: { id: parseInt(id), businessId }, data: dataToUpdate });
        }

        // --- Obtener y devolver el estado final ---
         const finalAppointment = await prisma.appointment.findUnique({
            where: { id: parseInt(id) },
            include: {
                client: { select: { firstName: true, lastName: true } },
                appointmentServices: { select: { serviceId: true } }
            }
         });

        if (!finalAppointment) {
            return res.status(404).json({ message: 'Cita no encontrada después de la actualización.' });
        }

        // Formatear respuesta igual que en GET
        const responseJson = {
            id: finalAppointment.id,
            clientId: finalAppointment.clientId,
            clientFirstName: finalAppointment.client?.firstName || 'Cliente',
            clientLastName: finalAppointment.client?.lastName || 'General',
            appointmentDate: finalAppointment.dateTime.toISOString().split('T')[0],
            appointmentTime: finalAppointment.dateTime.toTimeString().split(' ')[0].substring(0, 5),
            cost: finalAppointment.cost !== null ? Number(finalAppointment.cost) : null,
            status: finalAppointment.status,
            notes: finalAppointment.notes,
            extraNotes: finalAppointment.extraNotes,
            extraCost: finalAppointment.extraCost !== null ? Number(finalAppointment.extraCost) : null,
            serviceIds: finalAppointment.appointmentServices.map(s => s.serviceId),
            barberId: finalAppointment.barberId !== null ? Number(finalAppointment.barberId) : null
        };

        console.log(`[PUT /api/appointments/${id}] Respuesta de Prisma y envío al cliente:`, responseJson);
        res.json(responseJson);

    } catch (error) {
        console.error("Error al actualizar la cita:", error);
        if (error.code === 'P2025') { // Código de Prisma para "Registro no encontrado"
            return res.status(404).json({ message: 'Cita no encontrada o no pertenece a este negocio.' });
        }
        res.status(500).json({ message: "Error interno del servidor" });
    }
});
// --- ### FIN RUTA PUT CORREGIDA ### ---


// DELETE /api/appointments/:id
router.delete('/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const { businessId } = req.user;
    try {
        // Asegurar que la cita pertenece al negocio antes de borrar
        const appointmentToDelete = await prisma.appointment.findUnique({
            where: { id: parseInt(id) }
        });
        if (!appointmentToDelete || appointmentToDelete.businessId !== businessId) {
             return res.status(404).json({ message: 'Cita no encontrada o no pertenece a este negocio.' });
        }

        // Borrar primero las relaciones en appointmentServices (onDelete: Cascade debería manejar esto, pero es más seguro)
        await prisma.appointmentService.deleteMany({
             where: { appointmentId: parseInt(id) }
        });
        // Luego borrar la cita
        await prisma.appointment.delete({
            where: { id: parseInt(id) }
        });

        res.status(204).send();
    } catch (error) {
        console.error("Error al eliminar la cita:", error);
        // P2025 podría ocurrir si la cita se borra entre el findUnique y el delete
        if (error.code === 'P2025') {
            return res.status(404).json({ message: 'Cita no encontrada (posiblemente eliminada por otra acción).' });
        }
        res.status(500).json({ message: "Error interno del servidor" });
    }
});

module.exports = router;