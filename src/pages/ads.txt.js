// ads.txt : déclare qui a le droit de vendre la publicité du site.
import { CLIENT_PUB, ligneAdsTxt } from '../lib/pub.js';

export function GET() {
  const corps = CLIENT_PUB
    ? `${ligneAdsTxt(CLIENT_PUB)}\n`
    : '# Aucune régie publicitaire pour le moment.\n';
  return new Response(corps, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
