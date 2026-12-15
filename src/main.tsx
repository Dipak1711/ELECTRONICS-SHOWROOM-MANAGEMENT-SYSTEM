import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { DB } from './lib/store';
import App from './App';

DB.init();
createRoot(document.getElementById('root')!).render(<App />);
