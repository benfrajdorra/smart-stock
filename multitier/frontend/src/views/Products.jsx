import { useState } from 'react';
import { api } from '../api.js';
import { Empty, Field, fmt, Status, Table, useLoad } from '../ui.jsx';

const EMPTY = { name: '', sku: '', category_id: '', price: '0', quantity: '0', min_stock: '5' };

export default function Products({ version, onChange }) {
  const { data, error } = useLoad(() => Promise.all([api('/categories'), api('/products')]), version);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState('');
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try { await api('/products', 'POST', form); setForm(EMPTY); onChange(); }
    catch (err) { setMsg(err.message); }
  }

  async function remove(p) {
    if (!window.confirm(`Supprimer « ${p.name} » et son historique ?`)) return;
    await api('/products/' + p.id, 'DELETE');
    onChange();
  }

  return (
    <Status data={data} error={error}>
      {data && (
        <>
          <h2>Nouveau produit</h2>
          <form onSubmit={submit}>
            <Field label="Nom"><input value={form.name} onChange={set('name')} required /></Field>
            <Field label="SKU"><input value={form.sku} onChange={set('sku')} required /></Field>
            <Field label="Catégorie">
              <select value={form.category_id} onChange={set('category_id')}>
                <option value="">—</option>
                {data[0].map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Prix (DT)"><input type="number" step="0.01" min="0" value={form.price} onChange={set('price')} required /></Field>
            <Field label="Stock initial"><input type="number" min="0" value={form.quantity} onChange={set('quantity')} required /></Field>
            <Field label="Seuil d'alerte"><input type="number" min="0" value={form.min_stock} onChange={set('min_stock')} required /></Field>
            <button className="primary" type="submit">Ajouter le produit</button>
          </form>
          <div className="msg" role="alert">{msg}</div>

          <h2>Catalogue</h2>
          {data[1].length === 0 ? <Empty>Aucun produit. Ajoutez le premier avec le formulaire.</Empty> : (
            <Table headers={['Produit', 'SKU', 'Catégorie', 'Prix', 'Stock', 'Seuil', '']} num={[3, 4, 5]}
              rows={data[1].map(p => ({
                key: p.id,
                cells: [p.name, p.sku, p.category || '—', fmt(p.price) + ' DT',
                  <span className={'pill ' + (p.quantity <= p.min_stock ? 'low' : 'ok')}>{p.quantity}</span>,
                  p.min_stock,
                  <button className="link" onClick={() => remove(p)}>Supprimer</button>],
              }))} />
          )}
        </>
      )}
    </Status>
  );
}
