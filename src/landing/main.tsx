import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/landing.css';
import Landing from './Landing';

createRoot(document.getElementById('root')!).render(<StrictMode><Landing /></StrictMode>);
