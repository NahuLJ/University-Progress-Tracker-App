export interface UsuarioAdminRow {
    usuarioId: number;
    nombre: string;
    email: string;
    fechaRegistro: string;
    activo: boolean;
    totalCarreras?: number;
}

export interface UsuarioAdminFilters {
    search?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    incluirInactivos?: boolean;
    page?: number;
    limit?: number;
}
