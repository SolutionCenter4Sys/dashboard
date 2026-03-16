// Design System - Componentes Compartilhados para Layout Minimalista

export const LayoutStyles = {
  // Container principal
  pageContainer: "min-h-screen bg-[var(--background)] p-6",
  
  // Header da página
  pageHeader: "mb-8",
  pageTitle: "text-3xl font-light tracking-tight text-white mb-2",
  pageSubtitle: "text-sm text-[var(--text-secondary)] font-light",
  
  // Cards
  card: "bg-white/[0.02] backdrop-blur-xl border border-white/[0.05] rounded-2xl p-6 hover:bg-white/[0.03] transition-all duration-300",
  cardCompact: "bg-white/[0.02] backdrop-blur-xl border border-white/[0.05] rounded-xl p-4",
  cardHeader: "text-sm font-medium text-slate-300 mb-4 uppercase tracking-wider",
  
  // Inputs
  input: "w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-4 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[#89BAB1]/35 focus:border-[#89BAB1]/35 transition-all",
  select: "w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-4 py-2.5 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#89BAB1]/35 focus:border-[#89BAB1]/35 transition-all cursor-pointer",
  
  // Botões
  btnPrimary: "px-6 py-2.5 bg-[#FF5315] hover:bg-[#e94a10] text-white rounded-lg font-medium transition-all duration-200 shadow-lg shadow-[#FF5315]/30",
  btnSecondary: "px-6 py-2.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.1] text-white rounded-lg font-medium transition-all duration-200",
  btnIcon: "p-2.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.1] text-white rounded-lg transition-all duration-200",
  
  // Tabelas
  table: "w-full",
  tableHeader: "text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider text-left py-3 px-4 border-b border-white/[0.05]",
  tableRow: "border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors",
  tableCell: "py-4 px-4 text-sm text-[var(--text-primary)]",
  
  // Métricas/Stats
  statCard: "bg-gradient-to-br from-white/[0.03] to-white/[0.01] backdrop-blur-xl border border-white/[0.05] rounded-xl p-4",
  statLabel: "text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider mb-2",
  statValue: "text-2xl font-light text-white",
  statChange: "text-xs text-[var(--text-secondary)] mt-1",
  
  // Badges
  badge: "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium",
  badgeSuccess: "bg-[#89BAB1]/20 text-[#89BAB1] border border-[#89BAB1]/40",
  badgeWarning: "bg-[#FFE2A9]/20 text-[#FFE2A9] border border-[#FFE2A9]/45",
  badgeError: "bg-[#FF5315]/15 text-[#FF5315] border border-[#FF5315]/40",
  badgeInfo: "bg-[#89BAB1]/20 text-[#89BAB1] border border-[#89BAB1]/40",
  badgeNeutral: "bg-[#FFE2A9]/15 text-[#FFE2A9] border border-[#FFE2A9]/35",
  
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
    bg: "bg-[#FF5315]",
    text: "text-[#FFE2A9]",
    border: "border-[#FF5315]/35",
    hover: "hover:bg-[#e94a10]",
  },
  success: {
    bg: "bg-[#89BAB1]",
    text: "text-[#1f3f3a]",
    border: "border-[#89BAB1]/40",
    hover: "hover:bg-[#76a9a0]",
  },
  warning: {
    bg: "bg-[#FFE2A9]",
    text: "text-[#5d4a24]",
    border: "border-[#FFE2A9]/45",
    hover: "hover:bg-[#f2d08a]",
  },
  danger: {
    bg: "bg-[#FF5315]",
    text: "text-white",
    border: "border-[#FF5315]/40",
    hover: "hover:bg-[#e94a10]",
  },
  neutral: {
    bg: "bg-[#222239]",
    text: "text-[#FFE2A9]",
    border: "border-[#FFE2A9]/25",
    hover: "hover:bg-[#2f2f4f]",
  },
};
