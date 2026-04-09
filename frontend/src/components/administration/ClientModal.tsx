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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
            <div
                className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-3xl p-8 w-full max-w-md shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-[var(--text-primary)]">
                            {editingClient ? 'Editar Cliente' : 'Novo Cliente'}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            {editingClient ? `Editando: ${editingClient.nome}` : 'Preencha os dados do novo cliente'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        onSubmit({
                            nome: formData.get('nome') as string,
                            cnpj: (formData.get('cnpj') as string) || '',
                        });
                    }}
                    className="space-y-4"
                >
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide">
                            Nome do cliente *
                        </label>
                        <input
                            name="nome"
                            defaultValue={editingClient?.nome}
                            required
                            placeholder="Ex: Foursys Tecnologia"
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl px-4 py-3 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-colors placeholder:text-[var(--text-secondary)]/50 placeholder:font-normal"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide">
                            CNPJ <span className="normal-case font-normal">(opcional)</span>
                        </label>
                        <input
                            name="cnpj"
                            defaultValue={editingClient?.cnpj}
                            placeholder="00.000.000/0001-00"
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-colors font-mono placeholder:text-[var(--text-secondary)]/40 placeholder:font-sans"
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 text-sm font-semibold border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 rounded-xl transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="flex-1 py-3 text-sm font-bold bg-orange-500 hover:bg-orange-400 text-white rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-orange-500/20"
                        >
                            <Save size={16} />
                            {editingClient ? 'Salvar alterações' : 'Criar cliente'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
