export const prerender = false;

export function load({ params }: { params: { component: string } }) {
  return { component: params.component };
}
