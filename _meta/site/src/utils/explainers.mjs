// Explainers are optional, self-contained HTML pages that live next to an
// artifact's README (`<collection>/<artifact>/explainer.html`). The site
// serves each one verbatim at `<base><collection>/<artifact>/explainer/source.html`,
// shows it inside the site layout at `<base><collection>/<artifact>/explainer/`
// and links that page from the artifact page.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The build runs from _meta/site, so the vault root is two levels up.
const vaultRoot = resolve(process.cwd(), '../..');

export const explainerCollections = ['prompts', 'playbooks', 'skills', 'tools', 'agents'];

export function explainerFile(collection, id) {
  return join(vaultRoot, collection, id, 'explainer.html');
}

export function hasExplainer(collection, id) {
  const file = explainerFile(collection, id);
  return existsSync(file) && statSync(file).isFile();
}

export function readExplainer(collection, id) {
  return readFileSync(explainerFile(collection, id), 'utf8');
}

// Every explainer in the vault, with the page title taken from its <title>.
export function listExplainers() {
  const out = [];
  for (const collection of explainerCollections) {
    const dir = join(vaultRoot, collection);
    if (!existsSync(dir)) continue;
    for (const id of readdirSync(dir).sort()) {
      if (!hasExplainer(collection, id)) continue;
      const title = readExplainer(collection, id).match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() || id;
      out.push({ collection, id, title });
    }
  }
  return out;
}
