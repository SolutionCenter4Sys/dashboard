import { Bold, Italic, List, Heading1, Heading2, Heading3 } from 'lucide-react';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';

interface MarkdownToolbarProps {
    textareaRef: RefObject<HTMLTextAreaElement | null>;
    value: string;
    onChange: (value: string) => void;
}

export function MarkdownToolbar({ textareaRef, value, onChange }: MarkdownToolbarProps) {
    const { t } = useTranslation();
    const insertMarkdown = (prefix: string, suffix: string = '') => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = value.substring(start, end);
        const before = value.substring(0, start);
        const after = value.substring(end);

        const newValue = before + prefix + selectedText + suffix + after;
        onChange(newValue);

        // Reset focus and selection
        setTimeout(() => {
            textarea.focus();
            const newCursorPos = start + prefix.length + selectedText.length + suffix.length;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 10);
    };

    return (
        <div className="flex items-center gap-1 p-2 border-b border-rose-500/20 bg-black/10 rounded-t-xl">
            <button
                onClick={() => insertMarkdown('**', '**')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.bold')}
            >
                <Bold size={16} />
            </button>
            <button
                onClick={() => insertMarkdown('_', '_')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.italic')}
            >
                <Italic size={16} />
            </button>
            <div className="w-px h-4 bg-white/10 mx-1" />
            <button
                onClick={() => insertMarkdown('# ', '')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.heading_large')}
            >
                <Heading1 size={16} />
            </button>
            <button
                onClick={() => insertMarkdown('## ', '')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.heading_medium')}
            >
                <Heading2 size={16} />
            </button>
            <button
                onClick={() => insertMarkdown('### ', '')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.heading_small')}
            >
                <Heading3 size={16} />
            </button>
            <button
                onClick={() => insertMarkdown('- ', '')}
                className="p-1.5 hover:bg-rose-500/10 rounded text-[var(--text-secondary)] hover:text-rose-500 transition-colors"
                title={t('markdown_toolbar.list')}
            >
                <List size={16} />
            </button>
        </div>
    );
}
