// backend/src/routes/inventoryRoutes.js

const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
// --- ### CORRECCIÓN DE BUG ### ---
// const { PrismaClient } = require('@prisma/client'); // <- No uses esto
// const prisma = new PrismaClient(); // <- No crees una nueva instancia
const prisma = require('../prisma'); // <- Usa la instancia compartida
// --- ### FIN CORRECCIÓN ### ---

const router = express.Router();

// Middleware para proteger todas las rutas de este archivo
router.use(verifyToken);

// --- RUTAS DE PRODUCTOS ---

// Obtener todos los productos del negocio
// --- MODIFICACIÓN: Se añade 'include' para traer Category y Supplier ---
router.get('/products', async (req, res) => {
    try {
        const products = await prisma.product.findMany({
            where: { businessId: req.user.businessId },
            include: { // <--- AÑADIDO: Incluye los datos relacionados
                category: { select: { id: true, name: true } }, // Trae ID y nombre de categoría
                supplier: { select: { id: true, name: true } }  // Trae ID y nombre de proveedor
            },
            orderBy: { name: 'asc' }
        });

        // Formatear la respuesta para asegurar tipos y nombres
        const formattedProducts = products.map(p => ({
            id: p.id,
            name: p.name,
            barcode: p.barcode,
            currentStock: p.currentStock,
            minStock: p.minStock,
            price: Number(p.price), // Asegurar número
            cost: p.cost !== null ? Number(p.cost) : null, // Asegurar número o null
            categoryId: p.categoryId, // ID real
            categoryName: p.category?.name || 'General', // Nombre para UI, fallback si es null
            supplierId: p.supplierId, // ID real
            supplierName: p.supplier?.name || 'General', // Nombre para UI, fallback si es null
            createdAt: p.createdAt // Incluir si se usa en frontend
        }));
        res.json(formattedProducts);
    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ message: 'Error al obtener los productos.' });
    }
});

// Crear un nuevo producto
router.post('/products', async (req, res) => {
    const { name, barcode, currentStock, minStock, price, cost, supplierId, categoryId } = req.body;

    if (!name || name.trim() === '' || price === undefined || currentStock === undefined || minStock === undefined) {
         return res.status(400).json({ message: 'Nombre, Precio Venta y Stock (Actual/Mín) son obligatorios.' });
    }

    try {
        const newProduct = await prisma.product.create({
            data: {
                name: name.trim(),
                barcode: barcode ? barcode.trim() : null,
                currentStock: parseInt(currentStock) || 0,
                minStock: parseInt(minStock) || 0,
                price: parseFloat(price) || 0,
                cost: cost !== undefined && cost !== null && cost !== '' ? parseFloat(cost) : null,
                supplierId: supplierId ? parseInt(supplierId) : null, // Ya estaba correcto
                categoryId: categoryId ? parseInt(categoryId) : null, // Ya estaba correcto
                businessId: req.user.businessId,
            },
             include: { // Incluimos los nombres al crear también, para devolverlos
                category: { select: { name: true } },
                supplier: { select: { name: true } }
            }
        });
         // Formatear respuesta al crear
        const formattedProduct = {
             ...newProduct,
            price: Number(newProduct.price),
            cost: newProduct.cost !== null ? Number(newProduct.cost) : null,
            categoryName: newProduct.category?.name || 'General',
            supplierName: newProduct.supplier?.name || 'General'
        };
        res.status(201).json(formattedProduct);
    } catch (error) {
        console.error("Error creating product:", error);
        if (error.code === 'P2002' && error.meta?.target?.includes('barcode') && barcode) {
            return res.status(409).json({ message: 'Ya existe un producto con ese código de barras.' });
        }
        if (error.code === 'P2003') {
             if (error.meta?.field_name?.includes('categoryId')) { return res.status(400).json({ message: 'La categoría seleccionada no existe.' }); }
             if (error.meta?.field_name?.includes('supplierId')) { return res.status(400).json({ message: 'El proveedor seleccionado no existe.' }); }
        }
        res.status(500).json({ message: 'Error al crear el producto.' });
    }
});

// Actualizar un producto existente
// --- MODIFICACIÓN: Añadimos include al actualizar ---
router.put('/products/:id', async (req, res) => {
    const { id } = req.params;
    const { name, barcode, currentStock, minStock, price, cost, supplierId, categoryId } = req.body;

    if (!name || price === undefined || currentStock === undefined || minStock === undefined ) {
         return res.status(400).json({ message: 'Faltan campos obligatorios (nombre, precios, stock).' });
    }

    try {
        const updatedProduct = await prisma.product.update({
            where: {
                id: parseInt(id),
                businessId: req.user.businessId
            },
            data: {
                name: name.trim(),
                barcode: barcode ? barcode.trim() : null,
                currentStock: parseInt(currentStock) || 0,
                minStock: parseInt(minStock) || 0,
                price: parseFloat(price) || 0,
                cost: cost !== undefined && cost !== null && cost !== '' ? parseFloat(cost) : null,
                categoryId: categoryId ? parseInt(categoryId) : null,
                supplierId: supplierId ? parseInt(supplierId) : null,
            },
            include: { // <--- AÑADIDO: Incluye nombres al actualizar
                category: { select: { name: true } },
                supplier: { select: { name: true } }
            }
        });
         // Formatear respuesta al actualizar
        const formattedProduct = {
             ...updatedProduct,
            price: Number(updatedProduct.price),
            cost: updatedProduct.cost !== null ? Number(updatedProduct.cost) : null,
            categoryName: updatedProduct.category?.name || 'General',
            supplierName: updatedProduct.supplier?.name || 'General'
        };
        res.json(formattedProduct);
    } catch (error) {
        console.error("Error updating product:", error);
        if (error.code === 'P2025') { return res.status(404).json({ message: 'Producto no encontrado.' }); }
        if (error.code === 'P2002' && error.meta?.target?.includes('barcode') && barcode) { return res.status(409).json({ message: 'Ya existe otro producto con ese código de barras.' }); }
        if (error.code === 'P2003') {
             if (error.meta?.field_name?.includes('categoryId')) { return res.status(400).json({ message: 'La categoría seleccionada no existe.' }); }
             if (error.meta?.field_name?.includes('supplierId')) { return res.status(400).json({ message: 'El proveedor seleccionado no existe.' }); }
        }
        res.status(500).json({ message: 'Error al actualizar el producto.' });
    }
});

// Actualizar stock de un producto
router.put('/products/:id/stock', async (req, res) => {
    // ... (sin cambios en esta ruta) ...
    const { id } = req.params;
    const { adjustment } = req.body;

    if (adjustment === undefined || isNaN(parseInt(adjustment))) {
        return res.status(400).json({ message: 'Se requiere un ajuste numérico.' });
    }

    try {
        const productBeforeUpdate = await prisma.product.findUnique({
             where: { id: parseInt(id), businessId: req.user.businessId },
             select: { currentStock: true } // Solo necesitamos el stock actual
        });

        if (!productBeforeUpdate) {
             return res.status(404).json({ message: 'Producto no encontrado.' });
        }

        const newStock = productBeforeUpdate.currentStock + parseInt(adjustment);

        const updatedProduct = await prisma.product.update({
            where: {
                id: parseInt(id),
                // businessId: req.user.businessId // Ya verificado arriba
            },
            data: {
                currentStock: newStock // Usamos el valor calculado
            },
             include: { // Incluimos nombres para devolver info completa
                category: { select: { name: true } },
                supplier: { select: { name: true } }
            }
        });
         const formattedProduct = {
             ...updatedProduct,
            price: Number(updatedProduct.price),
            cost: updatedProduct.cost !== null ? Number(updatedProduct.cost) : null,
            categoryName: updatedProduct.category?.name || 'General',
            supplierName: updatedProduct.supplier?.name || 'General'
        };
        res.json(formattedProduct);
    } catch (error) {
         console.error("Error adjusting stock:", error);
        // El P2025 ya se maneja arriba
        res.status(500).json({ message: 'Error al ajustar el stock.' });
    }
});

// Eliminar un producto
router.delete('/products/:id', async (req, res) => {
    // ... (sin cambios en esta ruta) ...
    const { id } = req.params;
    try {
        await prisma.product.delete({
            where: {
                id: parseInt(id),
                businessId: req.user.businessId
            }
        });
        res.status(204).send();
    } catch (error) {
        console.error("Error deleting product:", error);
        if (error.code === 'P2025') {
             return res.status(404).json({ message: 'Producto no encontrado.' });
        }
        if (error.code === 'P2003') {
             return res.status(409).json({ message: 'No se puede eliminar: el producto está asociado a ventas existentes.' });
        }
        res.status(500).json({ message: 'Error al eliminar el producto.' });
    }
});


// --- RUTAS DE GASTOS ---
// ... (GET /expenses, POST /expenses, PUT /expenses/:id/status, DELETE /expenses/:id sin cambios) ...
router.get('/expenses', async (req, res) => {
    try {
        const expenses = await prisma.expense.findMany({ where: { businessId: req.user.businessId }, include: { barber: { select: { name: true }}}, orderBy: { date: 'desc' } });
        const formattedExpenses = expenses.map(e => ({ ...e, amount: Number(e.amount), type: e.type === 'Prestamo' ? 'Préstamo' : 'Gasto', status: e.status, barberName: e.barber?.name }));
        res.json(formattedExpenses);
    } catch (error) { console.error("Error fetching expenses:", error); res.status(500).json({ message: 'Error al obtener los gastos.' }); }
});
router.post('/expenses', async (req, res) => {
    const { description, amount, date, type, barberId } = req.body;
    if (!description || amount === undefined || !date || !type) { return res.status(400).json({ message: 'Faltan campos obligatorios (descripción, monto, fecha, tipo).' }); }
     const expenseType = type === 'Préstamo' ? 'Prestamo' : 'Gasto';
     if (expenseType === 'Prestamo' && !barberId) { return res.status(400).json({ message: 'Se debe seleccionar un barbero para el tipo Préstamo.' }); }
    try {
        const newExpense = await prisma.expense.create({ data: { description, amount: parseFloat(amount) || 0, date: new Date(date), type: expenseType, barberId: expenseType === 'Prestamo' ? parseInt(barberId) : null, status: expenseType === 'Prestamo' ? 'Pendiente' : null, businessId: req.user.businessId, } });
        const formattedExpense = { ...newExpense, amount: Number(newExpense.amount), type: newExpense.type === 'Prestamo' ? 'Préstamo' : 'Gasto', status: newExpense.status }
        res.status(201).json(formattedExpense);
    } catch (error) { console.error("Error creating expense:", error); if (error.code === 'P2003' && error.meta?.field_name?.includes('barberId')) { return res.status(400).json({ message: 'El barbero seleccionado no existe.' }); } res.status(500).json({ message: 'Error al crear el gasto.' }); }
});
router.put('/expenses/:id/status', async (req, res) => {
    const { id } = req.params; const { status } = req.body;
    if (status !== 'Pagado') { return res.status(400).json({ message: "Solo se puede marcar como 'Pagado'." }); }
    try {
        const updatedExpense = await prisma.expense.update({ where: { id: parseInt(id), businessId: req.user.businessId, type: 'Prestamo' }, data: { status: 'Pagado' } });
        const formattedExpense = { ...updatedExpense, amount: Number(updatedExpense.amount), type: updatedExpense.type === 'Prestamo' ? 'Préstamo' : 'Gasto', status: updatedExpense.status }
        res.json(formattedExpense);
    } catch (error) { console.error("Error updating expense status:", error); if (error.code === 'P2025') { return res.status(404).json({ message: 'Gasto o préstamo no encontrado, o no es un préstamo.' }); } res.status(500).json({ message: 'Error al marcar como pagado.' }); }
});
router.delete('/expenses/:id', async (req, res) => {
    const { id } = req.params;
    try { await prisma.expense.delete({ where: { id: parseInt(id), businessId: req.user.businessId } }); res.status(204).send(); } catch (error) { console.error("Error deleting expense:", error); if (error.code === 'P2025') { return res.status(404).json({ message: 'Gasto no encontrado.' }); } res.status(500).json({ message: 'Error al eliminar el gasto.' }); }
});

// --- ### NUEVA RUTA: Actualizar estado de MÚLTIPLES gastos (préstamos) ### ---
router.put('/expenses/batch-status', async (req, res) => {
    const { ids, status } = req.body;

    // Validación básica
    if (!Array.isArray(ids) || ids.length === 0 || !status) {
        return res.status(400).json({ message: 'Se requiere un array de IDs y un estado.' });
    }
    if (status !== 'Pagado') {
         return res.status(400).json({ message: "El estado masivo solo puede ser 'Pagado'." });
    }
    // Convertir IDs a números enteros
    const numericIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
    if (numericIds.length !== ids.length) {
        return res.status(400).json({ message: 'Todos los IDs deben ser números válidos.' });
    }

    try {
        const updateResult = await prisma.expense.updateMany({
            where: {
                id: { in: numericIds },
                businessId: req.user.businessId, // Asegura que solo se actualicen los del negocio
                type: 'Prestamo', // Solo actualiza préstamos
                status: 'Pendiente' // Solo actualiza los que están pendientes
            },
            data: {
                status: 'Pagado',
            },
        });

        // updateResult.count contendrá el número de registros actualizados
        res.json({ message: `${updateResult.count} préstamo(s) marcados como pagados.` });

    } catch (error) {
        console.error("Error updating multiple expense statuses:", error);
        res.status(500).json({ message: 'Error al actualizar el estado de los préstamos.' });
    }
});
// --- ### FIN NUEVA RUTA ### ---


// --- RUTAS PARA CATEGORÍAS ---
// ... (sin cambios) ...
router.get('/categories', async (req, res) => { try { const categories = await prisma.category.findMany({ where: { businessId: req.user.businessId }, orderBy: { name: 'asc' } }); res.json(categories); } catch (error) { console.error("Error fetching categories:", error); res.status(500).json({ message: 'Error al obtener las categorías.' }); } });
router.post('/categories', async (req, res) => { const { name } = req.body; if (!name || name.trim() === '') { return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' }); } try { const newCategory = await prisma.category.create({ data: { name: name.trim(), businessId: req.user.businessId, } }); res.status(201).json(newCategory); } catch (error) { console.error("Error creating category:", error); if (error.code === 'P2002') { return res.status(409).json({ message: 'Ya existe una categoría con ese nombre.' }); } res.status(500).json({ message: 'Error al crear la categoría.' }); } });
router.delete('/categories/:id', async (req, res) => { const { id } = req.params; try { await prisma.category.delete({ where: { id: parseInt(id), businessId: req.user.businessId } }); res.status(204).send(); } catch (error) { console.error("Error deleting category:", error); if (error.code === 'P2025') { return res.status(404).json({ message: 'Categoría no encontrada.' }); } if (error.code === 'P2003') { return res.status(409).json({ message: 'No se puede eliminar: la categoría está asignada a productos.' }); } res.status(500).json({ message: 'Error al eliminar la categoría.' }); } });


// --- RUTAS PARA PROVEEDORES ---
// ... (sin cambios) ...
router.get('/suppliers', async (req, res) => { try { const suppliers = await prisma.supplier.findMany({ where: { businessId: req.user.businessId }, orderBy: { name: 'asc' } }); res.json(suppliers); } catch (error) { console.error("Error fetching suppliers:", error); res.status(500).json({ message: 'Error al obtener los proveedores.' }); } });
router.post('/suppliers', async (req, res) => { const { name } = req.body; if (!name || name.trim() === '') { return res.status(400).json({ message: 'El nombre del proveedor es obligatorio.' }); } try { const newSupplier = await prisma.supplier.create({ data: { name: name.trim(), businessId: req.user.businessId, } }); res.status(201).json(newSupplier); } catch (error) { console.error("Error creating supplier:", error); if (error.code === 'P2002') { return res.status(409).json({ message: 'Ya existe un proveedor con ese nombre.' }); } res.status(500).json({ message: 'Error al crear el proveedor.' }); } });
router.delete('/suppliers/:id', async (req, res) => { const { id } = req.params; try { await prisma.supplier.delete({ where: { id: parseInt(id), businessId: req.user.businessId } }); res.status(204).send(); } catch (error) { console.error("Error deleting supplier:", error); if (error.code === 'P2025') { return res.status(404).json({ message: 'Proveedor no encontrado.' }); } if (error.code === 'P2003') { return res.status(409).json({ message: 'No se puede eliminar: el proveedor está asignado a productos.' }); } res.status(500).json({ message: 'Error al eliminar el proveedor.' }); } });


module.exports = router; // Asegúrate que esta línea esté al final