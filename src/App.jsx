import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Catalog from './pages/Catalog.jsx';

// El panel se carga aparte: los clientes nunca descargan su código.
const Admin = lazy(() => import('./pages/Admin.jsx'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Catalog />} />
      <Route
        path="/admin"
        element={
          <Suspense fallback={<div className="grid min-h-dvh place-items-center text-steel">Cargando panel…</div>}>
            <Admin />
          </Suspense>
        }
      />
      <Route path="*" element={<Catalog />} />
    </Routes>
  );
}
