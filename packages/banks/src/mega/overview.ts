import type { Campaign } from '@catcher/core';
import { parse } from 'node-html-parser';
import { taipeiTime } from '../http/taipei-time';

export interface Discount {
  Title: string;
  Description: string;
  DetailPageLinkHtml: string;
  KeyValues?: { discount?: string[] };
}

export interface Table {
  id: string;
  title: string;
  exclusive: boolean;
  rows: string[];
}

export interface Row {
  ItemID: string;
  ActivityDescriptions: string[];
  LinkHref: string | null;
  ButtonText: string;
}

const day = 86_400_000;
const registrationGrace = 31 * day;
const upcomingLabel = '尚未開放登錄';

const textOf = (html: string) => parse(html).text.replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();

const fullYear = (year: string) => (Number(year) < 1911 ? Number(year) + 1911 : Number(year));

function endOf(period: string) {
  let year = '';
  let end = Infinity;
  for (const [, ownYear, month, date] of period.matchAll(/(?:(\d{3,4})\/)?(\d{1,2})\/(\d{1,2})/g)) {
    year = ownYear ?? year;
    if (year) end = taipeiTime(fullYear(year), month, date).getTime() + day;
  }
  return end;
}

export const findPages = (discounts: Discount[], now = Date.now()) =>
  discounts
    .filter(
      ({ KeyValues, Description }) =>
        KeyValues?.discount?.includes('Entry') && Description.includes('活動期間') && now < endOf(Description) + registrationGrace,
    )
    .flatMap(({ Title, DetailPageLinkHtml }) => {
      const path = /href="(\/[^"]+)"/.exec(DetailPageLinkHtml)?.[1];
      return path ? [{ title: textOf(Title), path }] : [];
    });

export const readTables = (html: string, pageTitle: string): Table[] =>
  html
    .split(/(?= activity-table="\w+")/)
    .slice(1)
    .flatMap((part) => {
      const id = /activity-table="(\w+)"/.exec(part)![1];
      const rows = /activity-rowId-list="([^"]*)"/.exec(part)?.[1].split('|').filter(Boolean) ?? [];
      const label = textOf(/l-contentBlock__title">([^<]*)/.exec(part)?.[1] ?? '');
      const exclusive = label.includes('擇一');
      const title = exclusive || !label ? pageTitle : `${pageTitle} ${label}`;
      return rows.length ? [{ id, title, exclusive, rows }] : [];
    });

function readOpening(cells: string[]) {
  const pattern = /(\d{3,4})\/(\d{1,2})\/(\d{1,2})\D{0,6}?(上午|下午)?\s*(\d{1,2})(?::(\d{2})|時)/;
  const [, year, month, date, half, hour, minute = '00'] = pattern.exec(cells.join(' ')) ?? [];
  if (!year) return 0;
  const hours = (Number(hour) % 12) + (half === '下午' || (!half && Number(hour) >= 12) ? 12 : 0);
  return taipeiTime(fullYear(year), month, date, `${String(hours).padStart(2, '0')}:${minute}`).getTime();
}

export const isOpenRow = ({ LinkHref }: Row) => Boolean(LinkHref);

export function toCampaign({ ItemID, ActivityDescriptions, ...row }: Row, table: Table, now = Date.now()): Campaign | null {
  const isUpcoming = row.ButtonText === upcomingLabel;
  if (!isUpcoming && !row.LinkHref) return null;
  const cells = ActivityDescriptions.map(textOf);
  const opening = isUpcoming ? readOpening(cells) : 0;
  return {
    id: ItemID,
    name: [table.title, cells[0]].filter(Boolean).join(' '),
    registered: false,
    ...(table.exclusive && { exclusiveGroup: table.id }),
    ...(isUpcoming && (opening > now ? { opensAt: new Date(opening).toISOString() } : { upcoming: true })),
  };
}
