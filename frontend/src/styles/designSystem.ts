// Design System - Componentes Compartilhados para Layout Minimalista

export const LayoutStyles = {
  // Container principal
  pageContainer: "min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6",
  
  // Header da página
  pageHeader: "mb-8",
  pageTitle: "text-3xl font-light tracking-tight text-white mb-2",
  pageSubtitle: "text-sm text-slate-400 font-light",
  
  // Cards
  card: "bg-white/[0.02] backdrop-blur-xl border border-white/[0.05] rounded-2xl p-6 hover:bg-white/[0.03] transition-all duration-300",
  cardCompact: "bg-white/[0.02] backdrop-blur-xl border border-white/[0.05] rounded-xl p-4",
  cardHeader: "text-sm font-medium text-slate-300 mb-4 uppercase tracking-wider",
  
  // Inputs
  input: "w-full bg-white/[0.03] border border-white/[0.08] rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/30 transition-all",
  select: "w-full bg-white/[0.03] border border-white/[0.08] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/30 transition-all cursor-pointer",
  
  // Botões
  btnPrimary: "px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-lg font-medium transition-all duration-200 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40",
  btnSecondary: "px-6 py-2.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.1] text-white rounded-lg font-medium transition-all duration-200",
  btnIcon: "p-2.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.1] text-white rounded-lg transition-all duration-200",
  
  // Tabelas
  table: "w-full",
  tableHeader: "text-xs font-medium text-slate-400 uppercase tracking-wider text-left py-3 px-4 border-b border-white/[0.05]",
  tableRow: "border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors",
  tableCell: "py-4 px-4 text-sm text-slate-300",
  
  // Métricas/Stats
  statCard: "bg-gradient-to-br from-white/[0.03] to-white/[0.01] backdrop-blur-xl border border-white/[0.05] rounded-xl p-4",
  statLabel: "text-xs font-medium text-slate-400 uppercase tracking-wider mb-2",
  statValue: "text-2xl font-light text-white",
  statChange: "text-xs text-slate-500 mt-1",
  
  // Badges
  badge: "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium",
  badgeSuccess: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  badgeWarning: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  badgeError: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
  badgeInfo: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  badgeNeutral: "bg-slate-500/10 text-slate-400 border border-slate-500/20",
  
  // Dividers
  divider: "border-t border-white/[0.05] my-6",
  
  // Spacing
  section: "space-y-6",
  grid2: "grid grid-cols-1 md:grid-cols-2 gap-6",
  grid3: "grid grid-cols-1 md:grid-cols-3 gap-6",
  grid4: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6",
  
  // Animações
  fadeIn: "animate-in fade-in duration-300",
  slideIn: "animate-in slide-in-from-bottom-4 duration-300",
};

export const Colors = {
  primary: {
    bg: "bg-blue-600",
    text: "text-blue-400",
    border: "border-blue-500/20",
    hover: "hover:bg-blue-600",
  },
  success: {
    bg: "bg-emerald-600",
    text: "text-emerald-400",
    border: "border-emerald-500/20",
    hover: "hover:bg-emerald-600",
  },
  warning: {
    bg: "bg-amber-600",
    text: "text-amber-400",
    border: "border-amber-500/20",
    hover: "hover:bg-amber-600",
  },
  danger: {
    bg: "bg-rose-600",
    text: "text-rose-400",
    border: "border-rose-500/20",
    hover: "hover:bg-rose-600",
  },
  neutral: {
    bg: "bg-slate-600",
    text: "text-slate-400",
    border: "border-slate-500/20",
    hover: "hover:bg-slate-600",
  },
};
