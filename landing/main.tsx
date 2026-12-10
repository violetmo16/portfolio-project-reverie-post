import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/tokens.css';
import '../src/styles/base.css';
import '../src/styles/components.css';
import '../src/styles/landing.css';
import Landing from '../src/landing/Landing';

createRoot(document.getElementById('root')!).render(<StrictMode><Landing /></StrictMode>);
