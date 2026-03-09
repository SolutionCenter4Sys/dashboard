import { X, Save } from 'lucide-react';
import type { Client } from '../../types';

interface ClientModalProps {
    isOpen: boolean;
    editingClient: Client | null;
    onClose: () => void;
    onSubmit: (data: { nome: string; cnpj: string }) => void;
}

export function ClientModal({ isOpen, editingClient, onClose, onSubmit }: ClientModalProps) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1a1c24] border border-white/10 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">{editingClient ? 'Editar Cliente' : 'Novo Cliente'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
                </div>
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    onSubmit({
                        nome: formData.get('nome') as string,
                        cnpj: formData.get('cnpj') as string,
                    });
                }} className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Nome do cliente</label>
                        <input name="nome" defaultValue={editingClient?.nome} required className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 focus:ring-2 focus:ring-blue-500/50 outline-none" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">CNPJ (opcional)</label>
                        <input name="cnpj" defaultValue={editingClient?.cnpj} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 focus:ring-2 focus:ring-blue-500/50 outline-none" />
                    </div>
                    <button type="submit" className="w-full ui-btn-primary py-3 font-bold flex items-center justify-center gap-2"><Save size={18} /> Salvar</button>
                </form>
            </div>
        </div>
    );
}
