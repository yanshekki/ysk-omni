/**
 * Pure SVG lightweight data visualizations (zero chart library bloat).
 */

export interface HourlyBucket {
  hour: string;
  ok: number;
  err: number;
  avgMs?: number;
}

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderDonutRingSvg(
  percent: number,
  tone: 'ok' | 'warn' | 'danger' | 'primary' = 'primary',
  size = 44,
): string {
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const stroke = 4.2;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const offset = (c - (pct / 100) * c).toFixed(2);
  const circ = c.toFixed(2);
  return `
  <svg class="ysk-donut ysk-donut--${tone}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="ysk-donut-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" />
    <circle class="ysk-donut-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90 ${size / 2} ${size / 2})" />
  </svg>`;
}

export function renderHourlyAreaChartSvg(
  buckets: HourlyBucket[],
  labels?: { ok?: string; err?: string; empty?: string },
): string {
  const list = Array.isArray(buckets) && buckets.length ? buckets : [];
  if (!list.length) {
    return `<div class="ysk-chart-empty muted">${esc(labels?.empty || 'No 24h traffic yet')}</div>`;
  }

  const w = 640;
  const h = 168;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const totals = list.map((b) => (b.ok || 0) + (b.err || 0));
  const maxVal = Math.max(4, ...totals);
  const stepX = list.length > 1 ? plotW / (list.length - 1) : plotW;

  const pts = list.map((b, i) => {
    const val = (b.ok || 0) + (b.err || 0);
    const x = Number((padL + i * stepX).toFixed(1));
    const y = Number((padT + plotH - (val / maxVal) * plotH).toFixed(1));
    const errH = Number((((b.err || 0) / maxVal) * plotH).toFixed(1));
    return { x, y, val, ok: b.ok || 0, err: b.err || 0, errH, hour: b.hour, avgMs: b.avgMs || 0 };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`)
    .join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x},${padT + plotH} L${pts[0].x},${padT + plotH} Z`;

  const gridLines = [0, 0.5, 1]
    .map((ratio) => {
      const y = (padT + plotH * (1 - ratio)).toFixed(1);
      const v = Math.round(maxVal * ratio);
      return `
      <line class="ysk-chart-grid" x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" />
      <text class="ysk-chart-axis" x="${padL - 6}" y="${Number(y) + 3.5}" text-anchor="end">${v}</text>`;
    })
    .join('');

  const xTicks = pts
    .filter((_, i) => i % 4 === 0 || i === pts.length - 1)
    .map(
      (p) =>
        `<text class="ysk-chart-axis" x="${p.x}" y="${h - 6}" text-anchor="middle">${esc(p.hour)}</text>`,
    )
    .join('');

  const errBars = pts
    .filter((p) => p.err > 0)
    .map(
      (p) =>
        `<rect class="ysk-chart-err-bar" x="${(p.x - 3).toFixed(1)}" y="${(padT + plotH - p.errH).toFixed(1)}" width="6" height="${Math.max(2, p.errH)}" rx="2"><title>${esc(p.hour)} · Errors: ${p.err}</title></rect>`,
    )
    .join('');

  const dots = pts
    .map(
      (p) =>
        `<circle class="ysk-chart-dot ${p.val > 0 ? 'is-live' : ''}" cx="${p.x}" cy="${p.y}" r="${p.val > 0 ? 3 : 1.8}"><title>${esc(p.hour)} — ${esc(labels?.ok || 'OK')}: ${p.ok}, ${esc(labels?.err || 'Err')}: ${p.err}${p.avgMs ? ` (${p.avgMs} ms)` : ''}</title></circle>`,
    )
    .join('');

  return `
  <div class="ysk-area-chart-wrap">
    <svg class="ysk-area-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="24h traffic trend">
      <defs>
        <linearGradient id="yskAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--brand-blue)" stop-opacity="0.32" />
          <stop offset="100%" stop-color="var(--brand-green)" stop-opacity="0.01" />
        </linearGradient>
        <linearGradient id="yskLineGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="var(--brand-blue)" />
          <stop offset="100%" stop-color="var(--brand-green)" />
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#yskAreaGrad)" />
      <path d="${linePath}" fill="none" stroke="url(#yskLineGrad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      ${errBars}
      ${dots}
      ${xTicks}
    </svg>
  </div>`;
}
