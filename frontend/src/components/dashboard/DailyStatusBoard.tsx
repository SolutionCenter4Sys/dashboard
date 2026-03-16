import { useEffect, useMemo, useState } from 'react';
import { Edit3, Save } from 'lucide-react';

const DAILY_STATUS_KEY = 'qa_nexus_daily_status_v1';
const DAILY_STATUS_MAX_CHARS = 420;

interface DailyStatusBoardProps {
  projectId?: string;
}

export function DailyStatusBoard({ projectId }: DailyStatusBoardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('- Build estável\n- Execução dentro da meta\n- Sem bloqueios críticos');

  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = localStorage.getItem(DAILY_STATUS_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      setText(parsed[projectId] ?? '- Atualize o status do dia em bullets');
    } catch {
      setText('- Atualize o status do dia em bullets');
    }
  }, [projectId]);

  const save = () => {
    if (!projectId) return;
    try {
      const raw = localStorage.getItem(DAILY_STATUS_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      parsed[projectId] = text;
      localStorage.setItem(DAILY_STATUS_KEY, JSON.stringify(parsed));
    } catch {
      // noop
    }
    setIsEditing(false);
  };

  const lines = useMemo(
    () => text.split('\n').map((line) => line.trim()).filter(Boolean),
    [text]
  );
  const visibleLines = expanded ? lines : lines.slice(0, 4);

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/10">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-[var(--text-primary)]">Status do Dia</h3>
        <button
          onClick={() => (isEditing ? save() : setIsEditing(true))}
          className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 hover:bg-white/5 text-[var(--text-primary)] transition-all flex items-center gap-1"
        >
          {isEditing ? <Save size={14} /> : <Edit3 size={14} />}
          {isEditing ? 'Salvar' : 'Editar'}
        </button>
      </div>

      {isEditing ? (
        <textarea
          value={text}
          maxLength={DAILY_STATUS_MAX_CHARS}
          onChange={(e) => setText(e.target.value.slice(0, DAILY_STATUS_MAX_CHARS))}
          className="w-full min-h-[140px] bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg p-3 text-sm text-[var(--text-primary)]"
          placeholder="- Bullet 1&#10;- Bullet 2&#10;- Bullet 3"
        />
      ) : (
        <div className="space-y-1">
          {visibleLines.map((line, idx) => (
            <p key={`${line}-${idx}`} className="text-sm text-[var(--text-primary)]">
              {line.startsWith('-') ? line : `- ${line}`}
            </p>
          ))}
          {lines.length > 4 && (
            <button
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-2 text-xs text-orange-400 hover:text-orange-300"
            >
              {expanded ? 'Ver menos' : 'Ver mais'}
            </button>
          )}
        </div>
      )}
      {isEditing && (
        <div className="mt-2 text-[11px] text-[var(--text-secondary)] text-right">
          {text.length}/{DAILY_STATUS_MAX_CHARS}
        </div>
      )}
    </div>
  );
}
