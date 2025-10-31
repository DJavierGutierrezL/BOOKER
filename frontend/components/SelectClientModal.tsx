// frontend/src/components/SelectClientModal.tsx

import React, { useState, useMemo } from 'react';
import { Client } from '../types';
import Modal from './Modal'; // Asegúrate de que Modal.tsx esté en la misma carpeta o ajusta la ruta
import { UserPlusIcon } from './icons/UserPlusIcon'; // Asegúrate de que los iconos estén en ./icons/
import { SearchIcon } from './icons/SearchIcon';

interface SelectClientModalProps {
    isOpen: boolean;
    onClose: () => void;
    clients: Client[];
    onSelectClient: (clientId: number) => void; // Recibe el ID del cliente seleccionado
}

const SelectClientModal: React.FC<SelectClientModalProps> = ({ isOpen, onClose, clients, onSelectClient }) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filtra la lista de clientes para la búsqueda, excluyendo "Cliente General"
    const filteredClients = useMemo(() => {
        const regularClients = clients.filter(c => c.firstName.toLowerCase() !== 'cliente general');
        if (!searchTerm) {
            return regularClients;
        }
        return regularClients.filter(client =>
            `${client.firstName} ${client.lastName || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            client.phone?.includes(searchTerm)
        );
    }, [clients, searchTerm]);

    // Llama a la función onSelectClient con el ID elegido y cierra el modal
    const handleSelect = (clientId: number) => {
        onSelectClient(clientId);
        onClose();
    };

    // Función especial para seleccionar "Cliente General"
    const handleSelectGeneral = () => {
        const generalClient = clients.find(c => c.firstName.toLowerCase() === 'cliente general');
        // Pasa el ID del cliente general si existe, o 0 si no (App.tsx lo manejará)
        onSelectClient(generalClient?.id || 0);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Iniciar Venta para Cliente">
            <div className="flex flex-col space-y-4">
                {/* Campo de búsqueda */}
                <div className="relative">
                    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Buscar cliente por nombre o teléfono..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full p-2 pl-10 border border-neutral-700 rounded-lg bg-neutral-800 text-white" // Ajusta estilos si es necesario
                    />
                </div>

                {/* Opción Fija: Cliente General */}
                <div
                    onClick={handleSelectGeneral}
                    className="w-full flex items-center gap-3 p-3 bg-primary/10 border border-primary/30 text-primary font-semibold rounded-lg hover:bg-primary/20 transition-colors cursor-pointer"
                >
                    <UserPlusIcon className="w-6 h-6" />
                    <div className="text-left">
                        <p>Cliente General</p>
                        <p className="text-xs font-normal">Para ventas rápidas sin un cliente específico.</p>
                    </div>
                </div>

                {/* Lista filtrada de clientes */}
                <div className="max-h-80 overflow-y-auto pr-2 space-y-2 border-t border-border pt-4">
                    {filteredClients.map(client => (
                        <div
                            key={client.id}
                            onClick={() => handleSelect(client.id)}
                            className="p-3 flex justify-between items-center bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors"
                        >
                            <div>
                                <p className="font-semibold">{`${client.firstName} ${client.lastName || ''}`}</p>
                                <p className="text-xs text-muted-foreground">{client.phone}</p>
                            </div>
                        </div>
                    ))}
                    {/* Mensaje si no hay resultados */}
                    {filteredClients.length === 0 && searchTerm && (
                        <div className="text-center p-8 text-muted-foreground">
                            No se encontraron clientes con "{searchTerm}".
                        </div>
                    )}
                     {filteredClients.length === 0 && !searchTerm && (
                        <div className="text-center p-8 text-muted-foreground">
                            No hay clientes registrados (aparte de Cliente General).
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};

// ¡IMPORTANTE! Exporta el componente para que pueda ser importado
export default SelectClientModal;