/** What a `<script>` tag loads: `window.pluvaelia`, and every block of code drawn at once. */
import * as page from './page.js';

declare global {
  interface Window {
    pluvaelia: typeof page;
  }
}

window.pluvaelia = page;

const start = () => {
  for (const { error } of page.run()) {
    if (error) console.error(error);
  }
};

// <script data-manual> leaves the page alone until it calls pluvaelia.run() itself.
if (document.currentScript?.dataset.manual === undefined) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
