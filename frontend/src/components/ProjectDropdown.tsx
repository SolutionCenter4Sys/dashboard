import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronDown, Briefcase, Filter } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { ProjectSelectionPanel } from './projects/ProjectSelectionPanel';

export function ProjectDropdown() {
    const { t } = useTranslation();
    const {
        clients,
        projects,
        viewMode,
        activeProjectId,
        setActiveProjectId,
        selectedProjectIds,
        setSelectedProjectIds,
    } = useData();
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClientId, setSelectedClientId] = useState<string>('all');
    const [selectedFase, setSelectedFase] = useState<string>('all');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [panelPos, setPanelPos] = useState({ top: 0, left: 0 });

    const isDashboardMode = viewMode === 'dashboard';
    const selectedProjects = projects.filter((p) => selectedProjectIds.includes(p.id));
    const activeProject = projects.find(p => p.id === activeProjectId);
    const activeClient = clients.find(c => c.id === activeProject?.cliente_id);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const clickedTrigger = dropdownRef.current?.contains(target);
            const clickedPanel = panelRef.current?.contains(target);
            if (!clickedTrigger && !clickedPanel) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !triggerRef.current) return;

        const updatePanelPosition = () => {
            if (!triggerRef.current) return;
            const rect = triggerRef.current.getBoundingClientRect();
            const desiredLeft = rect.left;
            const panelWidth = 500;
            const maxLeft = Math.max(16, window.innerWidth - panelWidth - 16);
            const left = Math.min(Math.max(16, desiredLeft), maxLeft);
            const top = rect.bottom + 8;
            setPanelPos({ top, left });
        };

        updatePanelPosition();
        window.addEventListener('resize', updatePanelPosition);
        window.addEventListener('scroll', updatePanelPosition, true);

        return () => {
            window.removeEventListener('resize', updatePanelPosition);
            window.removeEventListener('scroll', updatePanelPosition, true);
        };
    }, [isOpen]);

    const filteredProjects = useMemo(() => {
        return projects.filter(p => {
            const matchesSearch = p.nome_projeto.toLowerCase().includes(searchTerm.toLowerCase()) ||
                clients.find(c => c.id === p.cliente_id)?.nome.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesClient = selectedClientId === 'all' || p.cliente_id === selectedClientId;
            const matchesFase = selectedFase === 'all' || p.fase === selectedFase;

            return matchesSearch && matchesClient && matchesFase;
        });
    }, [projects, clients, searchTerm, selectedClientId, selectedFase]);

    const categories = Array.from(new Set(projects.map(p => p.fase))).filter(Boolean);

    useEffect(() => {
        if (!isDashboardMode && !activeProjectId && projects.length > 0) {
            setActiveProjectId(projects[0].id);
        }
    }, [isDashboardMode, activeProjectId, projects, setActiveProjectId]);

    const clearLocalFilters = () => {
        setSearchTerm('');
        setSelectedClientId('all');
        setSelectedFase('all');
    };

    const handleSelectProjectSingle = (projectId: string) => {
        setActiveProjectId(projectId);
        setSelectedProjectIds([projectId]);
        setIsOpen(false);
        clearLocalFilters();
    };

    const handleToggleProjectMulti = (projectId: string) => {
        setSelectedProjectIds((prev) => {
            const hasProject = prev.includes(projectId);
            const next = hasProject ? prev.filter((id) => id !== projectId) : [...prev, projectId];
            if (next.length === 1) {
                setActiveProjectId(next[0]);
            }
            if (next.length === 0) {
                setActiveProjectId(null);
            }
            return next;
        });
    };

    const handleSelectAllProjects = () => {
        setSelectedProjectIds([]);
        setActiveProjectId(null);
    };

    const buttonSubtitle = isDashboardMode
        ? selectedProjects.length === 0
            ? t('project_dropdown.all_projects')
            : selectedProjects.length === 1
                ? selectedProjects[0].nome_projeto
                : t('project_dropdown.selected_projects_count', { count: selectedProjects.length })
        : (activeClient?.nome || t('project_dropdown.active_project'));

    const buttonTitle = isDashboardMode
        ? selectedProjects.length === 1
            ? (clients.find(c => c.id === selectedProjects[0].cliente_id)?.nome || t('project_dropdown.project_selection'))
            : t('project_dropdown.project_selection')
        : (activeProject?.nome_projeto || t('project_dropdown.select_project'));

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Trigger Button */}
            <button
                ref={triggerRef}
                onClick={() => setIsOpen(!isOpen)}
                className={clsx(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-semibold whitespace-nowrap transition-all",
                    activeProject || selectedProjects.length > 0 || isDashboardMode
                        ? "bg-gradient-to-r from-orange-500/90 to-pink-600/90 border-orange-500/50 hover:from-orange-500 hover:to-pink-600"
                        : "bg-gradient-to-r from-blue-500/90 to-cyan-500/90 border-blue-500/50 hover:from-blue-500 hover:to-cyan-500"
                )}
            >
                <Briefcase size={14} className="text-white/80 shrink-0" />
                <span className="text-white max-w-[160px] truncate">{buttonSubtitle}</span>
                <Filter size={13} className="text-white/70 shrink-0" />
                <ChevronDown size={14} className={clsx(
                    "text-white/70 shrink-0 transition-transform",
                    isOpen && "rotate-180"
                )} />
            </button>

            <ProjectSelectionPanel
                isOpen={isOpen}
                isDashboardMode={isDashboardMode}
                panelPos={panelPos}
                panelRef={panelRef}
                searchTerm={searchTerm}
                selectedClientId={selectedClientId}
                selectedFase={selectedFase}
                clients={clients}
                categories={categories}
                filteredProjects={filteredProjects}
                selectedProjectIds={selectedProjectIds}
                activeProjectId={activeProjectId}
                onClose={() => setIsOpen(false)}
                onSearchChange={setSearchTerm}
                onClientChange={setSelectedClientId}
                onFaseChange={setSelectedFase}
                onSelectAllProjects={handleSelectAllProjects}
                onToggleProject={handleToggleProjectMulti}
                onSelectSingleProject={handleSelectProjectSingle}
            />
        </div>
    );
}
