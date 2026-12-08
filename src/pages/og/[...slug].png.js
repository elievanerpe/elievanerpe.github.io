import { imagePartage } from '../../lib/image-partage.js';
import { pagesPartage } from '../../lib/pages-partage.js';

export async function getStaticPaths() {
  return (await pagesPartage()).map(p => ({ params: { slug: p.slug }, props: p }));
}

export async function GET({ props }) {
  const png = await imagePartage(props);
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}
