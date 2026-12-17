import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Dashboard from './views/Dashboard.jsx';
import Products from './views/Products.jsx';
import Movements from './views/Movements.jsx';
import Categories from './views/Categories.jsx';

const TABS = [
  ['dashboard', 'Dashboard', Dashboard],
  ['products', 'Produits', Products],
  ['movements', 'Mouvements', Movements],
  ['categories', 'Catégories', Categories],
];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [version, setVersion] = useState(0);
  const [low, setLow] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);

  // Met à jour le badge d'alertes après chaque modification
  useEffect(() => { api('/stats').then(s => setLow(s.low)).catch(() => {}); }, [version]);

  const View = TABS.find(t => t[0] === tab)[2];

  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">SmartStock</div>
          <nav>
            {TABS.map(([id, label]) => (
              <button key={id} aria-current={tab === id} onClick={() => setTab(id)}>
                {label}
                {id === 'dashboard' && low > 0 && <span className="badge">{low}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main><View version={version} onChange={refresh} /></main>
    </>
  );
}
