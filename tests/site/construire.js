// Construit le site une fois avant les tests : les tests du site lisent dist/.
import { execSync } from 'node:child_process';

export default function construire() {
  execSync('npx astro build', { stdio: 'pipe' });
}
