import { aircraftMenus, hasArticle, manualMenu, type MenuNode } from '../data/manual-menu';

const unfinished = (node: MenuNode): boolean => !!node.planned || (node.children ?? []).some(unfinished);

export const GET = () => {
  const [general, tactics, aircraft] = manualMenu.map(area => (area.children ?? []).filter(hasArticle));
  const titles = (nodes: MenuNode[]) => nodes.map(node => node.title).join(', ');
  const airframes = aircraft.map(node => (unfinished(node) ? `${node.title} (in progress)` : node.title)).join(', ');
  return Response.json({
    airframes: aircraftMenus.map(({ title, href, record }) => ({ title, manual: `/${href}`, record: `/${record}` })),
    answer: `Aircraft manuals: ${airframes}. Many more aircraft are planned. There are also general flight manuals (${titles(general)}) and tactics manuals (${titles(tactics)}).`,
  });
};
