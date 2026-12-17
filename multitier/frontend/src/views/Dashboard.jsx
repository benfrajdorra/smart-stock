import { api } from '../api.js';
import { Empty, fday, fmt, Status, Table, useLoad } from '../ui.jsx';

export default function Dashboard({ version }) {
  const { data, error } = useLoad(() => Promise.all([api('/stats'), api('/alerts')]), version);
  return (
    <Status data={data} error={error}>
      {data && <Content s={data[0]} alerts={data[1]} />}
    </Status>
  );
}

function Content({ s, alerts }) {
  const max = Math.max(1, ...s.byCategory.map(c => c.units));
  return (
    <>
      <h2>Vue d'ensemble</h2>
      <div className="cards">
        <div className="card"><small>Produits</small><strong>{fmt(s.products)}</strong></div>
        <div className="card"><small>Unités en stock</small><strong>{fmt(s.units)}</strong></div>
        <div className="card"><small>Valeur du stock</small><strong>{fmt(s.value)} DT</strong></div>
        <div className={'card' + (s.low ? ' warn' : '')}><small>Produits en stock faible</small><strong>{s.low}</strong></div>
      </div>

      <div className="cols">
        <div>
          <h2>Stock par catégorie</h2>
          <div className="panel bars">
            {s.byCategory.length === 0 && <p className="empty">Aucune donnée.</p>}
            {s.byCategory.map(c => (
              <div className="bar-row" key={c.name}>
                <span>{c.name}</span>
                <div className="track"><div className="fill" style={{ width: `${(c.units / max) * 100}%` }} /></div>
                <span className="val">{fmt(c.units)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2>Mouvements des 7 derniers jours</h2>
          {s.flow.length === 0 ? <Empty>Aucun mouvement récent.</Empty> : (
            <Table headers={['Jour', 'Entrées', 'Sorties']} num={[1, 2]}
              rows={s.flow.map(f => ({ key: f.day, cells: [fday(f.day), '+' + fmt(f.in_qty), '−' + fmt(f.out_qty)] }))} />
          )}
        </div>
      </div>

      <h2>Alertes de stock faible</h2>
      {alerts.length === 0 ? <Empty>Aucune alerte : tous les stocks sont au-dessus de leur seuil.</Empty> : (
        <Table headers={['Produit', 'SKU', 'Stock', 'Seuil', 'Statut']} num={[2, 3]}
          rows={alerts.map(a => ({
            key: a.id,
            cells: [a.name, a.sku, a.quantity, a.min_stock,
              <span className="pill low">{a.quantity === 0 ? 'Rupture' : 'À réapprovisionner'}</span>],
          }))} />
      )}
    </>
  );
}
