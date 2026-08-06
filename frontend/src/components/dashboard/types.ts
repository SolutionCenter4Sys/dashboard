export type HealthTone = 'emerald' | 'red' | 'orange' | 'yellow' | 'green' | 'slate';

/** Códigos do farol oficial (RN-STS) + Impedido (override / Status Geral). */
export type StatusCode =
    | 'nao_iniciado'
    | 'prazo'
    | 'risco'
    | 'critico'
    | 'concluido'
    | 'cancelado'
    | 'impedido';

export type StatusMeta = {
    code: StatusCode;
    icon: 'happy' | 'serious' | 'sad';
    label: string;
    tone: HealthTone;
};
