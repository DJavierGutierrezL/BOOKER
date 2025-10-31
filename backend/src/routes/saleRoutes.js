// backend/src/routes/saleRoutes.js

const express = require('express');
const router = express.Router();
const prisma = require('../prisma');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

// GET /api/sales/open -> Obtener todas las ventas con estado 'OPEN'
router.get('/open', async (req, res) => {
    try {
        const openSales = await prisma.sale.findMany({
            where: {
                businessId: req.user.businessId,
                status: 'OPEN',
            },
            include: {
                client: { select: { id: true, firstName: true, lastName: true } },
                items: {
                    select: {
                        id: true, // ID del SaleItem, crucial para eliminar
                        productId: true,
                        serviceId: true,
                        nameAtSale: true,
                        priceAtSale: true,
                        quantity: true,
                    }
                }
            },
            orderBy: { createdAt: 'asc' },
        });

        const formattedSales = openSales.map(sale => ({
            id: sale.id,
            clientName: `${sale.client.firstName} ${sale.client.lastName || ''}`.trim(),
            totalAmount: sale.items.reduce((acc, item) => acc + (Number(item.priceAtSale) * item.quantity), 0),
            items: sale.items
        }));

        res.json(formattedSales);
    } catch (error) {
        console.error("Error al obtener ventas abiertas:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// --- RUTA POST /api/sales CORREGIDA ---
// Ahora maneja la creación del "Cliente General" si no se proporciona un clientId
router.post('/', async (req, res) => {
    let { clientId, barberId } = req.body;
    const { businessId } = req.user; // Obtenemos el businessId del token

    try {
        // Si no se proporciona un clientId, busca o crea el "Cliente General"
        if (!clientId) {
            const clientGeneralName = 'Cliente General';
            let clientGeneral = await prisma.client.findFirst({
                where: {
                    businessId: businessId,
                    firstName: clientGeneralName,
                }
            });

            if (!clientGeneral) {
                // Si no existe, lo crea
                clientGeneral = await prisma.client.create({
                    data: {
                        businessId: businessId,
                        firstName: clientGeneralName,
                        phone: '0000000000', // Teléfono por defecto
                    }
                });
            }
            clientId = clientGeneral.id;
        }

        // Ahora crea la venta con el clientId (ya sea el proporcionado o el de Cliente General)
        const newSale = await prisma.sale.create({ 
            data: {
                businessId: businessId,
                clientId: parseInt(clientId),
                status: 'OPEN',
                barberId: barberId ? parseInt(barberId) : null,
            }
        });
        res.status(201).json(newSale); // Devolvemos la venta completa

    } catch (error) {
        console.error("Error al crear la venta:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// POST /api/sales/:saleId/items -> Añadir un producto o servicio a una venta
router.post('/:saleId/items', async (req, res) => {
    const { saleId } = req.params;
    const { itemId, itemType } = req.body;
    if (!itemId || !itemType) return res.status(400).json({ message: 'Se requiere ID y tipo del item.' });

    try {
        let itemDetails;
        if (itemType === 'product') {
            itemDetails = await prisma.product.findUnique({ where: { id: parseInt(itemId) } });
        } else {
            itemDetails = await prisma.service.findUnique({ where: { id: parseInt(itemId) } });
        }
        if (!itemDetails) return res.status(404).json({ message: 'El item no fue encontrado.' });

        const newSaleItem = await prisma.saleItem.create({
            data: {
                saleId: parseInt(saleId),
                productId: itemType === 'product' ? itemDetails.id : null,
                serviceId: itemType === 'service' ? itemDetails.id : null,
                quantity: 1,
                priceAtSale: itemDetails.price,
                nameAtSale: itemDetails.name,
            },
        });

        if (itemType === 'product') {
            await prisma.product.update({
                where: { id: itemDetails.id },
                data: { currentStock: { decrement: 1 } },
            });
        }
        res.status(201).json(newSaleItem);
    } catch (error) {
        console.error(`Error al añadir item a la venta ${saleId}:`, error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// DELETE /api/sales/items/:saleItemId -> Eliminar un item de una venta
router.delete('/items/:saleItemId', async (req, res) => {
    const { saleItemId } = req.params;
    try {
        const deletedItem = await prisma.saleItem.delete({
            where: { id: parseInt(saleItemId) }
        });

        if (deletedItem.productId) {
            await prisma.product.update({
                where: { id: deletedItem.productId },
                data: { currentStock: { increment: deletedItem.quantity } }
            });
        }
        res.status(204).send();
    } catch (error) {
        console.error("Error al eliminar item de la venta:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});


// PUT /api/sales/:saleId/status -> Actualizar el estado de una venta (Pagar, Cancelar)
router.put('/:saleId/status', async (req, res) => {
    const { saleId } = req.params;
    const { status } = req.body; 

    if (!['PAID', 'CANCELLED'].includes(status)) {
        return res.status(400).json({ message: "Estado no válido." });
    }

    try {
        if (status === 'CANCELLED') {
            const saleToCancel = await prisma.sale.findUnique({
                where: { id: parseInt(saleId) },
                include: { items: true }
            });
            if (saleToCancel) {
                for (const item of saleToCancel.items) {
                    if (item.productId) {
                        await prisma.product.update({
                            where: { id: item.productId },
                            data: { currentStock: { increment: item.quantity } }
                        });
                    }
                }
            }
        }

        const updatedSale = await prisma.sale.update({
            where: { id: parseInt(saleId) },
            data: { 
                status,
                completedAt: status === 'PAID' ? new Date() : null
            }
        });
        res.json(updatedSale);
    } catch (error) {
        console.error("Error al actualizar estado de la venta:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// GET /api/sales/completed -> Obtener todas las ventas pagadas para el dashboard
router.get('/completed', async (req, res) => {
    try {
        const completedSales = await prisma.sale.findMany({
            where: {
                businessId: req.user.businessId,
                status: 'PAID',
                completedAt: { not: null } // Asegurarnos de que tenga fecha
            },
            select: {
                id: true,
                completedAt: true,
                barberId: true, // Seleccionamos explícitamente el barberId de la Venta
                items: {
                    select: {
                        productId: true,
                        serviceId: true,
                        nameAtSale: true, 
                        priceAtSale: true,
                        quantity: true
                    }
                }
            },
            orderBy: { completedAt: 'desc' }, // Más recientes primero
        });

        // Formatear la data como la espera el Dashboard
        const formattedSales = completedSales.map(sale => ({
            id: sale.id,
            completedAt: sale.completedAt,
            totalAmount: sale.items.reduce((acc, item) => acc + (Number(item.priceAtSale) * item.quantity), 0),
            items: sale.items.map(item => ({
                name: item.nameAtSale, // <-- Aquí está el nombre del item
                itemId: item.productId || item.serviceId,
                type: item.productId ? 'PRODUCT' : 'SERVICE',
                unitPrice: Number(item.priceAtSale),
                quantity: item.quantity,
                barberId: item.serviceId ? sale.barberId : null
            }))
        }));

        res.json(formattedSales);
    } catch (error) {
        console.error("Error al obtener ventas completadas:", error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});


module.exports = router;