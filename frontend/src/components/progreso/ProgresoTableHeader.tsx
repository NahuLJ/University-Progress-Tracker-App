import { SUBJECT_ROW_COLUMNS, SUBJECT_ROW_GAP } from '../ui/SubjectRow';

const COLUMNAS = [
    { label: 'N.º', className: 'text-center' },
    { label: 'Código', className: 'text-left' },
    { label: 'Materia', className: 'text-left' },
    { label: 'Créd.', className: 'text-center' },
    { label: 'Estado', className: 'text-left' },
    { label: 'Nota', className: 'text-center' },
    { label: 'Tipo', className: 'text-center' },
];

export function ProgresoTableHeader() {
    return (
        <div role="rowgroup" className="hidden border-b border-hairline xl:block">
            <div
                role="row"
                className={`grid items-center px-5 py-3 ${SUBJECT_ROW_GAP} ${SUBJECT_ROW_COLUMNS}`}
            >
                {COLUMNAS.map((columna) => (
                    <span
                        key={columna.label}
                        role="columnheader"
                        className={`label ${columna.className}`}
                    >
                        {columna.label}
                    </span>
                ))}
                <span role="columnheader" className="label text-right">
                    <span className="sr-only">Acciones</span>
                </span>
            </div>
        </div>
    );
}
