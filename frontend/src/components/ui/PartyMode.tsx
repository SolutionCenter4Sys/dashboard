/**
 * 🎉 MODO FESTA 🎉
 * Ativa-se digitando "festa" a qualquer momento na aplicação.
 * Para desativar: pressione ESC ou clique na tela.
 */
import { useEffect, useState, useCallback } from 'react';

const EMOJIS = ['🎉', '🎊', '🦄', '🚀', '🎈', '⭐', '🌟', '✨', '🎆', '🥳', '🍕', '🎸', '💃', '🕺', '🎯', '🏆'];
const COLORS = ['#FF5315', '#14b8a6', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f97316'];

const PIECES = 80;

interface Piece {
    id: number;
    x: number;
    size: number;
    color: string;
    emoji: string;
    delay: number;
    duration: number;
    rotation: number;
    isEmoji: boolean;
    swayAmount: number;
}

function randomBetween(a: number, b: number) {
    return a + Math.random() * (b - a);
}

function generatePieces(): Piece[] {
    return Array.from({ length: PIECES }, (_, i) => ({
        id: i,
        x: randomBetween(0, 100),
        size: randomBetween(8, 22),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
        delay: randomBetween(0, 3),
        duration: randomBetween(3, 7),
        rotation: randomBetween(0, 360),
        isEmoji: Math.random() > 0.45,
        swayAmount: randomBetween(30, 90),
    }));
}

const MESSAGES = [
    '🦄 Modo Festa ATIVADO!',
    '🚀 É hora de celebrar!',
    '🎉 Luisa aprovou!',
    '💃 QA never stops dancing!',
    '🏆 Deploy em produção? PARTY!',
];

interface PartyModeProps {
    active: boolean;
    onDeactivate: () => void;
}

export function PartyMode({ active, onDeactivate }: PartyModeProps) {
    const [pieces] = useState<Piece[]>(() => generatePieces());
    const [msgIndex] = useState(() => Math.floor(Math.random() * MESSAGES.length));

    useEffect(() => {
        if (!active) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDeactivate(); };
        window.addEventListener('keydown', onKey);
        // Auto-desativa após 12s
        const timer = setTimeout(onDeactivate, 12000);
        return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer); };
    }, [active, onDeactivate]);

    if (!active) return null;

    return (
        <div
            className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden"
            style={{ userSelect: 'none' }}
        >
            {/* Overlay sutíl com gradiente pulsante */}
            <div
                className="absolute inset-0 pointer-events-auto"
                onClick={onDeactivate}
                style={{
                    background: 'radial-gradient(ellipse at center, rgba(255,83,21,0.07) 0%, transparent 70%)',
                    animation: 'party-pulse 1s ease-in-out infinite alternate',
                }}
            />

            {/* Confete + emojis */}
            {pieces.map(p => (
                <div
                    key={p.id}
                    style={{
                        position: 'absolute',
                        left: `${p.x}%`,
                        top: '-60px',
                        fontSize: p.isEmoji ? `${p.size + 4}px` : undefined,
                        width: p.isEmoji ? undefined : p.size,
                        height: p.isEmoji ? undefined : p.size * 0.5,
                        backgroundColor: p.isEmoji ? undefined : p.color,
                        borderRadius: p.isEmoji ? undefined : '2px',
                        animation: `party-fall ${p.duration}s ${p.delay}s ease-in infinite`,
                        transform: `rotate(${p.rotation}deg)`,
                        opacity: 0.92,
                    }}
                >
                    {p.isEmoji ? p.emoji : ''}
                </div>
            ))}

            {/* Mensagem central flutuante */}
            <div
                className="absolute top-8 left-1/2 -translate-x-1/2 pointer-events-none"
                style={{ animation: 'party-bounce 0.6s ease-out' }}
            >
                <div
                    className="px-6 py-3 rounded-2xl font-black text-white text-lg shadow-2xl border border-white/20"
                    style={{
                        background: 'linear-gradient(135deg, #FF5315, #f59e0b)',
                        boxShadow: '0 0 40px rgba(255,83,21,0.5)',
                        animation: 'party-pulse 0.8s ease-in-out infinite alternate',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {MESSAGES[msgIndex]}
                </div>
                <p className="text-center text-[11px] text-white/60 mt-2">
                    Pressione ESC ou clique para sair do modo festa
                </p>
            </div>

            <style>{`
                @keyframes party-fall {
                    0%   { transform: translateY(0) rotate(0deg) translateX(0); opacity: 1; }
                    50%  { transform: translateY(50vh) rotate(180deg) translateX(var(--sway, 40px)); }
                    100% { transform: translateY(110vh) rotate(360deg) translateX(0); opacity: 0.3; }
                }
                @keyframes party-pulse {
                    from { opacity: 1; }
                    to   { opacity: 0.7; }
                }
                @keyframes party-bounce {
                    0%   { transform: translateX(-50%) scale(0) rotate(-10deg); }
                    60%  { transform: translateX(-50%) scale(1.15) rotate(3deg); }
                    80%  { transform: translateX(-50%) scale(0.95) rotate(-1deg); }
                    100% { transform: translateX(-50%) scale(1) rotate(0deg); }
                }
            `}</style>
        </div>
    );
}

// ── Hook: detecta a sequência "festa" digitada ────────────────────────────────
export function usePartyMode() {
    const [active, setActive] = useState(false);
    const bufferRef = { current: '' };

    const deactivate = useCallback(() => setActive(false), []);

    useEffect(() => {
        const SEQUENCE = 'festa';
        let buf = '';
        let timer: ReturnType<typeof setTimeout>;

        const onKey = (e: KeyboardEvent) => {
            // Ignora quando está em um input/textarea
            const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

            buf += e.key.toLowerCase();
            if (buf.length > SEQUENCE.length) buf = buf.slice(-SEQUENCE.length);

            clearTimeout(timer);
            timer = setTimeout(() => { buf = ''; }, 2000);

            if (buf === SEQUENCE) {
                buf = '';
                setActive(true);
            }
        };

        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer); };
    }, []);

    // também expõe ref para evitar warning lint
    bufferRef.current = '';

    return { active, deactivate, activate: () => setActive(true) };
}
