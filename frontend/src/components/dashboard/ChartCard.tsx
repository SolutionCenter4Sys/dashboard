export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="glass-panel rounded-2xl p-4 border border-white/10">
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2">{title}</h3>
            {children}
        </div>
    );
}
