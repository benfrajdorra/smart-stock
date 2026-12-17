import { useEffect, useState } from 'react';

export const fmt = n => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
export const fdate = s => new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
export const fday = s => s.slice(8, 10) + '/' + s.slice(5, 7);

// Charge des données au montage et à chaque changement de "version"
export function useLoad(loader, version) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setError('');
    loader().then(d => active && setData(d)).catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [version]);
  return { data, error };
}

export function Status({ data, error, children }) {
  if (error) return <p className="error">Impossible de joindre l'API ({error}). Vérifiez que le conteneur backend tourne.</p>;
  if (!data) return <p className="empty">Chargement…</p>;
  return children;
}

export function Table({ headers, rows, num = [] }) {
  return (
    <div className="wrap">
      <table>
        <thead><tr>{headers.map((t, i) => <th key={i} className={num.includes(i) ? 'num' : ''}>{t}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.key}>
              {r.cells.map((c, i) => <td key={i} className={num.includes(i) ? 'num' : ''}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Field = ({ label, children }) => <label>{label}{children}</label>;
export const Empty = ({ children }) => <div className="panel empty">{children}</div>;
