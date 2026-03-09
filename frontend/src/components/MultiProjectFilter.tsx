import { Filter, Users, Briefcase, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useTranslation } from 'react-i18next';
import type { Client, Project } from '../types';
import { MultiSelectDropdown } from './selectors/MultiSelectDropdown';
import { DateRangeDropdown } from './selectors/DateRangeDropdown';

export function MultiProjectFilter() {
    const { t } = useTranslation();
    const {
        clients,
        projects,
        selectedClientIds,
        setSelectedClientIds,
        selectedProjectIds,
        setSelectedProjectIds,
        statusFilter,
        setStatusFilter,
        dateRange,
        setDateRange
    } = useData();

    const toggleClient = (clientId: string) => {
        setSelectedClientIds((prev: string[]) =>
            prev.includes(clientId)
                ? prev.filter((id: string) => id !== clientId)
                : [...prev, clientId]
        );
    };

    const toggleProject = (projectId: string) => {
        setSelectedProjectIds((prev: string[]) =>
            prev.includes(projectId)
                ? prev.filter((id: string) => id !== projectId)
                : [...prev, projectId]
        );
    };

    const clearFilters = () => {
        setSelectedClientIds([]);
        setSelectedProjectIds([]);
        setStatusFilter('all');
        setDateRange({ start: '', end: '' });
    };

    const hasFilters = selectedClientIds.length > 0 || selectedProjectIds.length > 0 || statusFilter !== 'all' || dateRange.start !== '' || dateRange.end !== '';

    const filteredProjects = projects.filter((p: Project) =>
        selectedClientIds.length === 0 || selectedClientIds.includes(p.cliente_id)
    );

    const clientOptions = clients.map((client: Client) => ({
        id: client.id,
        label: client.nome,
    }));

    const projectOptions = filteredProjects.map((project: Project) => {
        const client = clients.find((item: Client) => item.id === project.cliente_id);
        return {
            id: project.id,
            label: project.nome_projeto,
            description: client?.nome,
        };
    });

    return (
        <div className="flex items-center gap-3">
            <MultiSelectDropdown
                icon={<Users size={16} className="text-blue-500" />}
                label={selectedClientIds.length === 0
                    ? t('common.all_clients')
                    : t('multi_project_filter.selected_clients_count', { count: selectedClientIds.length })}
                accentClassName="hover:border-blue-500/50"
                panelWidthClassName="w-64"
                options={clientOptions}
                selectedIds={selectedClientIds}
                onToggle={toggleClient}
            />

            <MultiSelectDropdown
                icon={<Briefcase size={16} className="text-indigo-500" />}
                label={selectedProjectIds.length === 0
                    ? t('common.all_projects')
                    : t('multi_project_filter.selected_projects_count', { count: selectedProjectIds.length })}
                accentClassName="hover:border-indigo-500/50"
                panelWidthClassName="w-72"
                options={projectOptions}
                selectedIds={selectedProjectIds}
                onToggle={toggleProject}
            />

            {/* Status Filter */}
            <div className="flex items-center gap-2 bg-[var(--input-bg)]/30 border border-[var(--input-border)] rounded-xl px-3 py-1.5 focus-within:border-emerald-500/50 transition-all">
                <Filter size={16} className="text-emerald-500" />
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer text-[var(--text-primary)]"
                >
                    <option value="all" className="bg-[var(--background)]">{t('common.status_all')}</option>
                    <option value="planning" className="bg-[var(--background)]">{t('common.status_planning')}</option>
                    <option value="execution" className="bg-[var(--background)]">{t('common.status_execution')}</option>
                    <option value="finished" className="bg-[var(--background)]">{t('common.status_finished')}</option>
                </select>
            </div>

            <DateRangeDropdown value={dateRange} onChange={setDateRange} />

            {/* Clear Filters Button */}
            {hasFilters && (
                <button
                    onClick={clearFilters}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 transition-all"
                >
                    <X size={14} />
                    {t('multi_project_filter.clear')}
                </button>
            )}
        </div>
    );
}
