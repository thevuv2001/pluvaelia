import './styles.css';
import { createRoot } from 'react-dom/client';
import { DocsApp, EditorApp } from './app';

/* The editor and the documentation load the same script, and say here which of the two they are. */
const root = document.getElementById('app')!;
createRoot(root).render(root.dataset.page === 'docs' ? <DocsApp /> : <EditorApp />);
