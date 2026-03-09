import { X, Save } from 'lucide-react';
import type { Client, Project } from '../../types';

interface ProjectModalProps {
    isOpen: boolean;
    editingProject: Project | null;
    clients: Client[];
    onClose: () => void;
    onSubmit: (data: Omit<Project, 'id'>) => void;
}

export function ProjectModal({ isOpen, editingProject, clients, onClose, onSubmit }: ProjectModalProps) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1a1c24] border border-white/10 rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">{editingProject ? 'Editar Projeto' : 'Novo Projeto'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
                </div>
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    onSubmit({
                        nome_projeto: formData.get('nome') as string,
                        cliente_id: formData.get('cliente_id') as string,
                        fase: formData.get('fase') as string,
                        data_inicio: formData.get('data_inicio') as string,
                        data_fim: formData.get('data_fim') as string,
                        uat_aprovado: formData.get('uat') === 'on',
                        qtd_replanejamento: parseInt(formData.get('replan') as string) || 0,
                    } as Omit<Project, 'id'>);
                }} className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Nome do projeto</label>
                        <input name="nome" defaultValue={editingProject?.nome_projeto} required className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none focus:ring-2 focus:ring-blue-500/50" />
                    </div>
                    <div className="col-span-2">
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Cliente</label>
                        <select name="cliente_id" defaultValue={editingProject?.cliente_id} required className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none">
                            {clients.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Data início</label>
                        <input type="date" name="data_inicio" defaultValue={editingProject?.data_inicio} required className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Data fim</label>
                        <input type="date" name="data_fim" defaultValue={editingProject?.data_fim} required className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Fase</label>
                        <select name="fase" defaultValue={editingProject?.fase || 'Planejamento'} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none">
                            <option>Planejamento</option>
                            <option>Execução</option>
                            <option>Finalizado</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Replanejamentos</label>
                        <input type="number" name="replan" defaultValue={editingProject?.qtd_replanejamento || 0} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none" />
                    </div>
                    <div className="col-span-2 flex items-center gap-2">
                        <input type="checkbox" name="uat" id="uat" defaultChecked={editingProject?.uat_aprovado} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <label htmlFor="uat" className="text-sm font-medium text-gray-300">UAT Aprovado</label>
                    </div>
                    <button type="submit" className="col-span-2 ui-btn-primary py-3 font-bold flex items-center justify-center gap-2 mt-4"><Save size={18} /> Salvar Projeto</button>
                </form>
            </div>
        </div>
    );
}
