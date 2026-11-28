import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import '../index.css';
import '../App.css';
import './Admin.css';
import Admin from './Admin';
import { SesionProvider } from '../sesion';
import { CatalogoProvider } from '../catalogo';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SesionProvider>
      <CatalogoProvider>
        <Admin />
      </CatalogoProvider>
    </SesionProvider>
  </React.StrictMode>,
);
