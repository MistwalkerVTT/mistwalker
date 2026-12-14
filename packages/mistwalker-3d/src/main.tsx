import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Dungeon3DSandbox } from './components/dungeon3d/Dungeon3DSandbox';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Dungeon3DSandbox apiBase="/api/3d" />
  </StrictMode>
);
