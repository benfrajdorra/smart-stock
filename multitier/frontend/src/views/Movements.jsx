import { useState } from 'react';
import { api } from '../api.js';
import { Empty, Field, fdate, Status, Table, useLoad } from '../ui.jsx';

const EMPTY = { product_id: '', type: 'IN', quantity: '1', note: '' };

export default function Movements({ version, onChange }) {
  const { data, error } = useLoad(() => Promise.all([api('/products'), api('/movements')]), version);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState('');
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try { await api('/movements', 'POST', form); setForm(EMPTY); onChange(); }
    catch (err) { setMsg(err.message); }
  }

  return (
    <Status data={data} error={error}>
      {data && (
        <>
          <h2>Enregistrer un mouvement</h2>
          <form onSubmit={submit}>
            <Field label="Produit">
              <select value={form.product_id} onChange={set('product_id')} required>
                <option value="">Choisir…</option>
                {data[0].map(p => <option key={p.id} value={p.id}>{p.name} (stock : {p.quantity})</option>)}
              </select>
            </Field>
            <Field label="Type">
              <select value={form.type} onChange={set('type')}>
                <option value="IN">Entrée</option>
                <option value="OUT">Sortie</option>
              </select>
            </Field>
            <Field label="Quantité"><input type="number" min="1" value={form.quantity} onChange={set('quantity')} required /></Field>
            <Field label="Note"><input maxLength="200" placeholder="Facultatif" value={form.note} onChange={set('note')} /></Field>
            <button className="primary" type="submit">Enregistrer</button>
          </form>
          <div className="msg" role="alert">{msg}</div>

          <h2>Historique (50 derniers)</h2>
          {data[1].length === 0 ? <Empty>Aucun mouvement enregistré.</Empty> : (
            <Table headers={['Date', 'Produit', 'Type', 'Quantité', 'Note']} num={[3]}
              rows={data[1].map(m => ({
                key: m.id,
                cells: [fdate(m.created_at), m.product,
                  <span className={'pill ' + m.type.toLowerCase()}>{m.type === 'IN' ? 'Entrée' : 'Sortie'}</span>,
                  m.quantity, m.note || ''],
              }))} />
          )}
        </>
      )}
    </Status>
  );
}
