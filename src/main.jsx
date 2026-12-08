import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import './styles/app.css';
import App from './App.jsx';
import { loadAssetMap } from './config/assetUrl.js';
import { startCloud } from './cloud/cloud.js';

loadAssetMap().then(() => createRoot(document.getElementById('root')).render(<App />));
// cloud saves start alongside (the game is playable straight away from the browser save)
startCloud();
