import { render } from 'preact';
import { App } from './app.jsx';
import './index.css';

render(<App />, document.getElementById('app'));

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((error) => {
    console.warn('Offline support is unavailable', error);
  });
}
