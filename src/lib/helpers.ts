/** Writing tools (`Helpers`) passed to the body of every page. */
import { route, ROUTES } from '../i18n/routes';
import type { Helpers, MiniOpts } from './page-types';
import { formatNumber } from './format';
import { attributsTableau, etiquettes } from './tableaux';
import { KIT } from './kit';
import P from '../data/params-2026.json';
import { PLANNED_IDS } from './planned';

const esc = (s: string | number) => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/g, '&amp;').replace(/</g, '&lt;');
import D from '../data/states.json';
type St = { code: string; name: string; agency: string; page: string; read: string; pending?: { law: string; text: string } };
/** Source registry: params-2026.json, plus each state's official page (st_TX) and form (form_TX). */
export const SOURCES: Record<string, { url: string; label: string }> = Object.fromEntries([
  ...Object.entries((P as unknown as { sources: Record<string, { url: string; label: { en: string } }> }).sources).map(([k, v]) => [k, { url: v.url, label: v.label.en }]),
  ...(D as unknown as { states: St[] }).states.map((s) => [`st_${s.code}`, s.pending
    ? { url: s.page, label: `${s.name} General Assembly, Senate Bill 1334: status and history, ${s.pending.law} (read December 10, 2026)` }
    : { url: s.page, label: `${s.agency}: official page (${s.read === 'read' ? 'read' : 'not readable by our reader'} on November 13, 2026)` }]),
  ...(D as unknown as { states: St[] }).states.filter((s) => s.pending).map((s) => [`law_${s.code}`, { url: s.pending!.text, label: `${s.name} General Assembly, ${s.pending!.law}: final text of Senate Bill 1334 (printer’s number 2011), new section 13.7 of the Medical Practice Act (read December 10, 2026)` }]),
]);
/** Column name as plain text, for the `data-label` of each cell (phone cards, lib/tableaux.ts). */
const attr = (s: string) => s.replace(/<[^>]*>/g, '').replace(/&(?!(?:[a-z]+|#\d+);)/g, '&amp;').replace(/"/g, '&quot;').trim();
/** Content table. From 3 columns it becomes a stack of cards under 768 px (`table.empile`, naive testers 2026-11-08). */
export function table(headers: string[], rows: Array<Array<string | number>>, caption?: string, align: Array<'l' | 'r'> = []) {
  const al = (i: number) => (align[i] === 'r' ? 'text-right' : 'text-left');
  const { classe } = attributsTableau('auto', headers.length);
  return `<div class="not-prose my-6 overflow-x-auto"><table class="journal w-full text-sm${classe ? ` ${classe}` : ''}">${caption ? `<caption class="mb-2 text-left text-sm text-navy-700">${caption}</caption>` : ''}<thead><tr>${headers.map((h, i) => `<th scope="col" class="px-3 py-2 font-semibold text-navy-900 ${al(i)}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => { const lab = etiquettes(headers, r.length); return `<tr>${r.map((c, i) => `<td data-label="${attr(lab[i])}" class="tabular-nums border-b border-navy-100 px-3 py-2 text-navy-800 ${al(i)}">${typeof c === 'number' ? esc(formatNumber(c, 0)) : c}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}
export const ext = (url: string, text: string) => `<a href="${url}" target="_blank" rel="nofollow noopener noreferrer">${text}</a>`;
export function link(id: string, text: string) {
  if (!ROUTES.some((r) => r.id === id)) { if (process.env.VITEST && !PLANNED_IDS.has(id)) throw new Error(`Unknown page id in link: ${id}`); return text; }
  return `<a href="${route(id, 'en')}">${text}</a>`;
}
export const box = (title: string, html: string) => `<aside class="boxnote not-prose"><p class="boxnote-title">${title}</p><div class="text-navy-800">${html}</div></aside>`;
export const mini = (kind: string, arg?: MiniOpts) => `<!--mini:${kind}${arg === undefined ? '' : `|${Buffer.from(JSON.stringify(arg)).toString('base64')}`}-->`;
export const src = (key: string, text?: string) => { const s = SOURCES[key]; if (!s) throw new Error(`Unknown source ${key}`); return ext(s.url, text ?? s.label); };
export function helpers(): Helpers {
  return { ...KIT, a: link, table, src, ext, box, mini };
}
