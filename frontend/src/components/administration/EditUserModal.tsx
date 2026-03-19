import { X, Mail, Edit2, AlertCircle, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import type { UserRole } from './CreateUserModal';

export interface AdminProfile {
    id: string;
    email: string;
    role: UserRole;
}

interface EditUserModalProps {
    isOpen: boolean;
    editingUser: AdminProfile | null;
    isUpdating: boolean;
    getRoleBadge: (role: string) => string;
    onClose: () => void;
    onSubmit: (data: { email: string; role: UserRole; resetPassword: boolean }) => void;
}

export function EditUserModal({ isOpen, editingUser, isUpdating, getRoleBadge, onClose, onSubmit }: EditUserModalProps) {
    if (!isOpen || !editingUser) return null;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1a1c24] border border-white/10 rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent flex items-center gap-2">
                            <Edit2 size={24} className="text-blue-500" />
                            Editar Usuário
                        </h2>
                        <p className="text-sm text-gray-400 mt-1">Altere email, perfil ou resete a senha</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const email = formData.get('email') as string;
                    const role = formData.get('role') as UserRole;
                    const resetPassword = formData.get('resetPassword') === 'on';
                    if (!email || !role) { toast.error('Preencha todos os campos obrigatórios'); return; }
                    if (editingUser.email === 'leticia.goncalves@foursys.com.br') {
                        toast.error('Não é possível editar a conta Master Admin!'); return;
                    }
                    onSubmit({ email, role, resetPassword });
                }} className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide mb-2 block">Email do usuário</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input type="email" name="email" required defaultValue={editingUser.email} placeholder="usuario@empresa.com"
                                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all" />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">* Alterar o e-mail atualiza o login do usuário</p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide mb-2 block">Perfil de acesso</label>
                        <select name="role" required defaultValue={editingUser.role}
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer">
                            <option value="User QA">User QA - Acesso básico</option>
                            <option value="Supervisor">Supervisor - Gerencia projetos</option>
                            <option value="Admin">Admin - Controle total</option>
                        </select>
                    </div>
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <input type="checkbox" name="resetPassword" id="resetPassword" className="mt-1 w-4 h-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500" />
                            <div>
                                <label htmlFor="resetPassword" className="text-sm font-semibold text-amber-400 cursor-pointer">🔑 Resetar Senha</label>
                                <p className="text-xs text-gray-400 mt-1">Marque esta opção para gerar uma nova senha temporária. O usuário receberá por e-mail e você verá no alert de confirmação.</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <p className="text-xs font-semibold text-gray-400 tracking-wide mb-2">Dados atuais:</p>
                        <div className="space-y-1 text-sm text-gray-300">
                            <p>📧 <strong>Email:</strong> {editingUser.email}</p>
                            <p>👤 <strong>Perfil:</strong> <span className={clsx("px-2 py-0.5 rounded text-xs font-bold", getRoleBadge(editingUser.role))}>{editingUser.role}</span></p>
                        </div>
                    </div>
                    <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="text-rose-400 flex-shrink-0 mt-0.5" size={16} />
                            <div>
                                <p className="text-xs font-semibold text-rose-400 mb-1">⚠️ Importante:</p>
                                <ul className="text-xs text-gray-400 space-y-1">
                                    <li>• Alterações são imediatas e permanentes</li>
                                    <li>• Mudança de e-mail afeta o login do usuário</li>
                                    <li>• Nova senha (se resetada) será enviada por e-mail</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={onClose}
                            className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                            <X size={18} />Cancelar
                        </button>
                        <button type="submit" disabled={isUpdating}
                            className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
                            {isUpdating ? <><Loader2 size={18} className="animate-spin" />Salvando...</> : <><Save size={18} />Salvar Alterações</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
