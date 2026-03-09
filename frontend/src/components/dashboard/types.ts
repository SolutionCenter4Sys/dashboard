export type HealthTone = 'emerald' | 'red' | 'orange' | 'yellow' | 'green';
export type StatusCode = 'concluido' | 'impedido' | 'critico' | 'risco' | 'prazo';

export type StatusMeta = {
    code: StatusCode;
    icon: 'happy' | 'serious' | 'sad';
    label: string;
    tone: HealthTone;
};
