import { X, Mail, Shield, AlertCircle, UserPlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export type UserRole = 'Admin' | 'Supervisor' | 'User QA';

interface CreateUserModalProps {
    isOpen: boolean;
    isUpdating: boolean;
    onClose: () => void;
    onSubmit: (email: string, role: UserRole) => void;
}

export function CreateUserModal({ isOpen, isUpdating, onClose, onSubmit }: CreateUserModalProps) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1a1c24] border border-white/10 rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                            <Shield size={24} className="text-orange-500" />
                            Novo Usuário Seguro
                        </h2>
                        <p className="text-sm text-gray-400 mt-1">Senha criptografada automaticamente com bcrypt</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const email = formData.get('email') as string;
                    const role = formData.get('role') as UserRole;
                    if (!email || !role) { toast.error('Preencha todos os campos'); return; }
                    onSubmit(email, role);
                }} className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide mb-2 block">Email do usuário</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input type="email" name="email" required placeholder="usuario@empresa.com"
                                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all" />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide mb-2 block">Perfil de acesso</label>
                        <select name="role" required defaultValue="User QA"
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 outline-none focus:ring-2 focus:ring-orange-500/50 appearance-none cursor-pointer">
                            <option value="User QA">User QA - Acesso básico</option>
                            <option value="Supervisor">Supervisor - Gerencia projetos</option>
                            <option value="Admin">Admin - Controle total</option>
                        </select>
                    </div>
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 space-y-2">
                        <div className="flex items-start gap-2">
                            <Shield className="text-emerald-400 flex-shrink-0 mt-0.5" size={16} />
                            <div className="space-y-1">
                                <p className="text-xs font-semibold text-emerald-400">🔐 Segurança Garantida:</p>
                                <ul className="text-xs text-gray-400 space-y-1">
                                    <li>✓ Senha criptografada com <strong>bcrypt</strong> (hash seguro)</li>
                                    <li>✓ Salt automático gerado pelo Supabase</li>
                                    <li>✓ Senha em texto claro <strong>NUNCA</strong> armazenada</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 space-y-2">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="text-blue-400 flex-shrink-0 mt-0.5" size={16} />
                            <div className="space-y-1">
                                <p className="text-xs font-semibold text-blue-400">📋 Como funciona:</p>
                                <ul className="text-xs text-gray-400 space-y-1">
                                    <li>• Senha temporária de 7 caracteres gerada</li>
                                    <li>• Senha exibida após criação (única vez)</li>
                                    <li>• Email confirmado automaticamente</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <button type="submit" disabled={isUpdating}
                        className="w-full ui-btn-primary py-3 font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                        {isUpdating ? <><Loader2 size={18} className="animate-spin" />Criando usuário seguro...</> : <><UserPlus size={18} />Criar Usuário Seguro</>}
                    </button>
                </form>
            </div>
        </div>
    );
}
