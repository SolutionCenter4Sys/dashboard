import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { useTranslation } from 'react-i18next';
import { FilterDrawerHeader } from './filters/FilterDrawerHeader';
import { SelectionFilterSection } from './filters/SelectionFilterSection';
import { DateRangeFilterSection } from './filters/DateRangeFilterSection';
import { FilterDrawerFooter } from './filters/FilterDrawerFooter';

interface AdvancedFiltersProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function AdvancedFilters({ isOpen, onClose }: AdvancedFiltersProps) {
    const { t } = useTranslation();
    const {
        clients,
        projects,
        selectedClientIds,
        setSelectedClientIds,
        selectedProjectIds,
        setSelectedProjectIds,
        dateRange,
        setDateRange,
        statusFilter,
        setStatusFilter
    } = useData();

    const [localClientIds, setLocalClientIds] = useState<string[]>(selectedClientIds);
    const [localProjectIds, setLocalProjectIds] = useState<string[]>(selectedProjectIds);
    const [localStatusFilter, setLocalStatusFilter] = useState<string[]>(
        statusFilter === 'all' ? [] : [statusFilter]
    );
    const [localDateRange, setLocalDateRange] = useState(dateRange);

    // Sync with global state when opened.
    useEffect(() => {
        if (isOpen) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setLocalClientIds(selectedClientIds);
            setLocalProjectIds(selectedProjectIds);
            setLocalStatusFilter(statusFilter === 'all' ? [] : [statusFilter]);
            setLocalDateRange(dateRange);
        }
    }, [isOpen, selectedClientIds, selectedProjectIds, statusFilter, dateRange]);

    const handleClientToggle = (clientId: string) => {
        setLocalClientIds(prev =>
            prev.includes(clientId)
                ? prev.filter(id => id !== clientId)
                : [...prev, clientId]
        );
    };

    const handleProjectToggle = (projectId: string) => {
        setLocalProjectIds(prev =>
            prev.includes(projectId)
                ? prev.filter(id => id !== projectId)
                : [...prev, projectId]
        );
    };

    const handleStatusToggle = (status: string) => {
        setLocalStatusFilter(prev =>
            prev.includes(status)
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    };

    const applyFilters = () => {
        setSelectedClientIds(localClientIds);
        setSelectedProjectIds(localProjectIds);
        setStatusFilter(localStatusFilter.length === 1 ? localStatusFilter[0] : 'all');
        setDateRange(localDateRange);
        onClose();
    };

    const clearFilters = () => {
        setLocalClientIds([]);
        setLocalProjectIds([]);
        setLocalStatusFilter([]);
        setLocalDateRange({ start: '', end: '' });
    };

    const selectedCount = localClientIds.length + localProjectIds.length + localStatusFilter.length + (localDateRange.start ? 1 : 0);

    // Filter projects by selected clients
    const filteredProjects = localClientIds.length > 0
        ? projects.filter(p => localClientIds.includes(p.cliente_id))
        : projects;

    const statusOptions = [
        { id: 'not-started', label: t('advanced_filters.status_not_started'), color: 'bg-gray-500' },
        { id: 'in-progress', label: t('advanced_filters.status_in_progress'), color: 'bg-blue-500' },
        { id: 'completed', label: t('advanced_filters.status_completed'), color: 'bg-emerald-500' },
        { id: 'on-hold', label: t('advanced_filters.status_on_hold'), color: 'bg-amber-500' }
    ];

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 animate-in fade-in duration-200"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-[var(--sidebar-bg)] shadow-2xl z-50 animate-in slide-in-from-right duration-300 flex flex-col border-l border-[var(--sidebar-border)]">
                <FilterDrawerHeader onClose={onClose} />
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    <SelectionFilterSection
                        title={t('advanced_filters.filter_by_clients')}
                        accentClass="bg-blue-500"
                        selectedCount={localClientIds.length}
                        options={clients.map((client) => ({ id: client.id, label: client.nome }))}
                        selectedIds={localClientIds}
                        onToggle={handleClientToggle}
                        checkboxAccentClass="checked:bg-blue-500 checked:border-blue-500"
                        activePanelClass="bg-blue-500/10 border-blue-500/50 shadow-lg shadow-blue-500/10"
                    />

                    <SelectionFilterSection
                        title={t('common.projects')}
                        accentClass="bg-purple-500"
                        selectedCount={localProjectIds.length}
                        options={filteredProjects.map((project) => ({
                            id: project.id,
                            label: project.nome_projeto,
                            subtitle: clients.find((c) => c.id === project.cliente_id)?.nome || t('advanced_filters.not_available'),
                        }))}
                        selectedIds={localProjectIds}
                        onToggle={handleProjectToggle}
                        checkboxAccentClass="checked:bg-purple-500 checked:border-purple-500"
                        activePanelClass="bg-purple-500/10 border-purple-500/50 shadow-lg shadow-purple-500/10"
                        columns={1}
                        scrollable
                    />

                    <SelectionFilterSection
                        title={t('advanced_filters.status')}
                        accentClass="bg-pink-500"
                        selectedCount={localStatusFilter.length}
                        options={statusOptions.map((status) => ({
                            id: status.id,
                            label: status.label,
                            dotColorClass: status.color,
                        }))}
                        selectedIds={localStatusFilter}
                        onToggle={handleStatusToggle}
                        checkboxAccentClass="checked:bg-pink-500 checked:border-pink-500"
                        activePanelClass="bg-pink-500/10 border-pink-500/50 shadow-lg shadow-pink-500/10"
                    />

                    <DateRangeFilterSection value={localDateRange} onChange={setLocalDateRange} />
                </div>

                <FilterDrawerFooter
                    selectedCount={selectedCount}
                    onClear={clearFilters}
                    onApply={applyFilters}
                />
            </div>
        </>
    );
}
