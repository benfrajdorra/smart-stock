import { useState } from 'react';
import { api } from '../api.js';
import { Empty, Field, Status, Table, useLoad } from '../ui.jsx';

export default function Categories({ version, onChange }) {
  const { data, error } = useLoad(() => api('/categories'), version);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try { await api('/categories', 'POST', { name }); setName(''); onChange(); }
    catch (err) { setMsg(err.message); }
  }

  async function remove(c) {
    setMsg('');
    try { await api('/categories/' + c.id, 'DELETE'); onChange(); }
    catch { setMsg('Suppression impossible : cette catégorie contient encore des produits.'); }
  }

  return (
    <Status data={data} error={error}>
      {data && (
        <>
          <h2>Nouvelle catégorie</h2>
          <form onSubmit={submit}>
            <Field label="Nom de la catégorie"><input value={name} onChange={e => setName(e.target.value)} required /></Field>
            <button className="primary" type="submit">Ajouter la catégorie</button>
          </form>
          <div className="msg" role="alert">{msg}</div>

          <h2>Catégories</h2>
          {data.length === 0 ? <Empty>Aucune catégorie.</Empty> : (
            <Table headers={['Nom', 'Produits', '']} num={[1]}
              rows={data.map(c => ({
                key: c.id,
                cells: [c.name, c.products, <button className="link" onClick={() => remove(c)}>Supprimer</button>],
              }))} />
          )}
        </>
      )}
    </Status>
  );
}
