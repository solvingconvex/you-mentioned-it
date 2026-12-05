import { createRoot } from 'react-dom/client';
import '@fontsource-variable/hanken-grotesk';
import './styles/tokens.css';
import './styles/base.css';
import './styles/screens.css';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
