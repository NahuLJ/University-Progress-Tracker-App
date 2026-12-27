export interface GrupoProgresos {
    anio: number;
    cuatrimestres: { cuatrimestre: number; progresos: any[] }[];
}

/** Agrupa los progresos por año y cuatrimestre, ordenados de menor a mayor. */
export function agruparProgresos(progresos: any[]): GrupoProgresos[] {
    const map = new Map<number, Map<number, any[]>>();
    for (const p of progresos) {
        const anio = p.anio ?? 0;
        const cuatrimestre = p.cuatrimestre ?? 0;
        if (!map.has(anio)) map.set(anio, new Map());
        const cmap = map.get(anio)!;
        if (!cmap.has(cuatrimestre)) cmap.set(cuatrimestre, []);
        cmap.get(cuatrimestre)!.push(p);
    }

    const result: GrupoProgresos[] = [];
    for (const [anio, cmap] of [...map.entries()].sort((a, b) => a[0] - b[0])) {
        const cuatrimestres = [...cmap.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([cuatrimestre, progresos]) => ({ cuatrimestre, progresos }));
        result.push({ anio, cuatrimestres });
    }
    return result;
}
