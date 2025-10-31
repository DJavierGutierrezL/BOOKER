// backend/src/routes/barberRoutes.js

const express = require('express');
const router = express.Router();
const prisma = require('../prisma');
const { verifyToken } = require('../middleware/authMiddleware');

// Middleware para todas las rutas de este archivo
router.use(verifyToken);

// GET /api/barbers -> Obtener todos los barberos del negocio del usuario
router.get('/', async (req, res) => {
    try {
        const barbers = await prisma.barber.findMany({
            where: {
                businessId: req.user.businessId
            },
            orderBy: {
                name: 'asc'
            }
        });
        // Convertimos 'commissionRate' a número para el frontend
        const formattedBarbers = barbers.map(b => ({
            ...b,
            commissionRate: Number(b.commissionRate)
        }));
        res.json(formattedBarbers);
    } catch (error) {
        console.error("Error al obtener barberos:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// POST /api/barbers -> Crear un nuevo barbero
router.post('/', async (req, res) => {
    // --- MODIFICACIÓN: Extraer commissionRate ---
    const { name, phone, commissionRate } = req.body;
    if (!name) {
        return res.status(400).json({ message: 'El nombre es obligatorio.' });
    }
    try {
        const newBarber = await prisma.barber.create({
            data: {
                name,
                phone,
                // --- MODIFICACIÓN: Añadir commissionRate ---
                commissionRate: commissionRate ? parseFloat(commissionRate) : 50.0, // Default 50%
                businessId: req.user.businessId,
            }
        });
        // Devolver el número formateado
        res.status(201).json({ ...newBarber, commissionRate: Number(newBarber.commissionRate) });
    } catch (error) {
        console.error("Error al crear barbero:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// PUT /api/barbers/:id -> Actualizar un barbero existente
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    // --- MODIFICACIÓN: Extraer commissionRate ---
    const { name, phone, isActive, commissionRate } = req.body;

    // Construir objeto de datos dinámicamente
    const dataToUpdate = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (phone !== undefined) dataToUpdate.phone = phone;
    if (isActive !== undefined) dataToUpdate.isActive = isActive;
    // --- MODIFICACIÓN: Añadir commissionRate ---
    if (commissionRate !== undefined) dataToUpdate.commissionRate = parseFloat(commissionRate);

    try {
        const updatedBarber = await prisma.barber.update({
            where: {
                id: parseInt(id),
                businessId: req.user.businessId 
            },
            data: dataToUpdate
        });
         // Devolver el número formateado
        res.json({ ...updatedBarber, commissionRate: Number(updatedBarber.commissionRate) });
    } catch (error) {
        console.error("Error al actualizar barbero:", error);
        if (error.code === 'P2025') {
            return res.status(404).json({ message: 'Barbero no encontrado.' });
        }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// DELETE /api/barbers/:id -> Eliminar un barbero
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.barber.delete({
            where: {
                id: parseInt(id),
                businessId: req.user.businessId
            }
        });
        res.status(204).send(); // 204 No Content
    } catch (error) {
        console.error("Error al eliminar barbero:", error);
        if (error.code === 'P2003') { 
            return res.status(409).json({ message: 'No se puede eliminar el barbero porque tiene citas asociadas.' });
        }
        if (error.code === 'P2025') {
            return res.status(404).json({ message: 'Barbero no encontrado.' });
        }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});


module.exports = router;