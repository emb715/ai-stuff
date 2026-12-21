import type { APIRoute } from 'astro';
import { listExplainers, readExplainer } from '../../../../utils/explainers.mjs';

// Serves an artifact's explainer.html verbatim. It is a standalone page,
// so it does not use the site layout.
export function getStaticPaths() {
  return listExplainers().map(({ collection, id }) => ({ params: { collection, id } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(readExplainer(params.collection!, params.id!), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
