import './globals.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

console.log('UI script loaded, waiting for DOM...');

window.addEventListener('DOMContentLoaded', () => {
  console.log('DOMContentLoaded fired');
  const container = document.getElementById('root');
  if (container) {
    const root = createRoot(container);
    root.render(<App />);
    console.log('React App mounted successfully');
  } else {
    console.error('Root element not found in HTML!');
  }
});
