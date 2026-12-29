export type TabKey = 'carreras' | 'materias' | 'creditos' | 'usuarios';

export interface TabItem<T extends string> {
    key: T;
    label: string;
    count?: number;
}

export const ADMIN_TAB_KEYS: TabKey[] = ['carreras', 'materias', 'creditos', 'usuarios'];
