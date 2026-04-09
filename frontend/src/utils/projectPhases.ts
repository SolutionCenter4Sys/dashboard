export interface PhaseConfig {
    label: string;
    bg: string;
    border: string;
    text: string;       // light mode text
    textDark: string;   // dark mode text
}

export const PROJECT_PHASES: PhaseConfig[] = [
    {
        label:    'Planejamento',
        bg:       'bg-amber-500/15',
        border:   'border-amber-500/30',
        text:     'text-amber-700',
        textDark: 'dark:text-amber-400',
    },
    {
        label:    'Verificação de USs',
        bg:       'bg-sky-500/15',
        border:   'border-sky-500/30',
        text:     'text-sky-700',
        textDark: 'dark:text-sky-400',
    },
    {
        label:    'Escrita dos Cenários',
        bg:       'bg-violet-500/15',
        border:   'border-violet-500/30',
        text:     'text-violet-700',
        textDark: 'dark:text-violet-400',
    },
    {
        label:    'Mapeamento de Dados',
        bg:       'bg-indigo-500/15',
        border:   'border-indigo-500/30',
        text:     'text-indigo-700',
        textDark: 'dark:text-indigo-400',
    },
    {
        label:    'Execução QA - End-to-end',
        bg:       'bg-emerald-500/15',
        border:   'border-emerald-500/30',
        text:     'text-emerald-700',
        textDark: 'dark:text-emerald-400',
    },
    {
        label:    'Execução QA - Smoke Test',
        bg:       'bg-teal-500/15',
        border:   'border-teal-500/30',
        text:     'text-teal-700',
        textDark: 'dark:text-teal-400',
    },
    {
        label:    'Suporte UAT',
        bg:       'bg-orange-500/15',
        border:   'border-orange-500/30',
        text:     'text-orange-700',
        textDark: 'dark:text-orange-400',
    },
    {
        label:    'Certificação QA',
        bg:       'bg-green-500/15',
        border:   'border-green-500/30',
        text:     'text-green-700',
        textDark: 'dark:text-green-400',
    },
    {
        label:    'Execução',
        bg:       'bg-emerald-500/15',
        border:   'border-emerald-500/30',
        text:     'text-emerald-700',
        textDark: 'dark:text-emerald-400',
    },
    {
        label:    'Concluído',
        bg:       'bg-blue-500/15',
        border:   'border-blue-500/30',
        text:     'text-blue-700',
        textDark: 'dark:text-blue-400',
    },
    {
        label:    'Pausado',
        bg:       'bg-gray-500/15',
        border:   'border-gray-500/30',
        text:     'text-gray-600',
        textDark: 'dark:text-gray-400',
    },
    {
        label:    'Cancelado',
        bg:       'bg-red-500/15',
        border:   'border-red-500/30',
        text:     'text-red-700',
        textDark: 'dark:text-red-400',
    },
];

export const PHASE_LABELS = PROJECT_PHASES.map(p => p.label);

export function getPhaseConfig(fase: string): PhaseConfig {
    return (
        PROJECT_PHASES.find(p => p.label === fase) ?? {
            label:    fase,
            bg:       'bg-blue-500/15',
            border:   'border-blue-500/30',
            text:     'text-blue-700',
            textDark: 'dark:text-blue-400',
        }
    );
}
