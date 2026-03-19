import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

interface PieWithLegendProps {
    data: Array<{ name: string; value: number; color: string }>;
    totalLabel: string;
}

export function PieWithLegend({ data, totalLabel }: PieWithLegendProps) {
    const total = data.reduce((acc, d) => acc + d.value, 0);
    return (
        <div className="flex flex-col gap-3">
            <div className="h-[180px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={data} dataKey="value" nameKey="name" innerRadius={38} outerRadius={64} cornerRadius={8} paddingAngle={2}>
                            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Pie>
                        <Tooltip
                            formatter={(value, name) => {
                                const numericValue = typeof value === 'number' ? value : Number(value || 0);
                                const pct = total > 0 ? ((numericValue / total) * 100).toFixed(1) : '0.0';
                                return [`${numericValue} (${pct}%)`, String(name)] as [string, string];
                            }}
                            contentStyle={{ backgroundColor: 'var(--sidebar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 10 }}
                        />
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                        <p className="text-lg font-extrabold text-[var(--text-primary)]">{total}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">{totalLabel}</p>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
                {data.slice(0, 6).map((d) => (
                    <div key={d.name} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                        <span className="text-sm text-[var(--text-secondary)] truncate flex-1">{d.name}</span>
                        <span className="text-sm font-bold text-[var(--text-primary)]">{d.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
