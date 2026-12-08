import { readFileSync } from 'node:fs';
import { iconeTelephone } from '../lib/image-partage.js';

export async function GET() {
  const svg = readFileSync(new URL('../../public/favicon.svg', import.meta.url), 'utf8');
  return new Response(iconeTelephone(svg), { headers: { 'Content-Type': 'image/png' } });
}
