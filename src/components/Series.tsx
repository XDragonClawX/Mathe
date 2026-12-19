import { useState } from 'react';
import { ChevronDown, Download, Plus, Undo2 } from 'lucide-react';
import type { ParamDef, PatternId } from '../patterns/types';
import { numberText, readings } from '../patterns/discovery';
import { seriesCsv, SERIES_LIMIT, type SeriesBook } from '../patterns/series';

interface Props {
  book: SeriesBook;
  id: PatternId;
  param: ParamDef;
  values: Record<string, number>;
}

export function Series({ book, id, param, values }: Props) {
  const [rows, setRows] = useState(() => book[id] ?? []);
  const metrics = readings(id, values);
  if (!metrics) return null;
  const last = rows.at(-1);
  const same = last && Object.keys(values).every(key => values[key] === last[key]);
  const full = rows.length >= SERIES_LIMIT;
  function save(next: typeof rows) {
    book[id] = next;
    setRows(next);
  }
  function download() {
    const data = new Blob([seriesCsv(id, rows)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data);
    link.download = 'PhiRaum-' + id + '.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }
  return (
    <details className="lab-series">
      <summary>Versuchsreihe <span aria-live="polite">{rows.length} / {SERIES_LIMIT}</span><ChevronDown size={16}/></summary>
      <p>Ändere den Regler und notiere die berechneten Modellwerte. Die Reihe bleibt bis zum Neuladen erhalten.</p>
      <div>
        <button type="button" className="series-add" disabled={same || full}
          onClick={() => save([...rows, { ...values }])}><Plus size={14}/>{full ? 'Reihe voll' : same ? 'Notiert' : 'Notieren'}</button>
        <button type="button" className="series-export" onClick={download} disabled={!rows.length} aria-label="CSV herunterladen"><Download size={14}/>CSV</button>
        <button type="button" disabled={!rows.length} onClick={() => save(rows.slice(0, -1))} aria-label="Letzten Eintrag entfernen" title="Letzten Eintrag entfernen"><Undo2 size={16}/></button>
      </div>
      {rows.length > 0 && <div className="series-table" tabIndex={0}>
        <table aria-label="Berechnete Werte, neueste zuerst">
          <thead><tr><th scope="col">{param.label}{param.unit && ' (' + param.unit.trim() + ')'}</th>
            {Object.keys(metrics).map((name, i) => <th key={name} scope="col" title={name}>
              {id === 'fibonacci' ? ['8 Schritte (°)', 'Runden'][i] : name}
            </th>)}</tr></thead>
          <tbody>{rows.slice().reverse().map((row, index) => <tr key={rows.length - index}>
            <th scope="row">{numberText(row[param.key])}</th>
            {Object.entries(readings(id, row)!).map(([name, n]) => <td key={name}>{numberText(n)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>}
    </details>
  );
}
