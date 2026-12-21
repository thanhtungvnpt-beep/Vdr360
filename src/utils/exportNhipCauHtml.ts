import {
  MagazineArticle,
  MagazineEvent,
  MagazineGalleryItem,
  MagazineRecognition,
  Vendor,
} from '../types/platform';
import { getVendorCommunityMeta } from '../data/nhipCauData';

export interface NhipCauExportInput {
  vendors: Vendor[];
  articles: MagazineArticle[];
  events: MagazineEvent[];
  gallery: MagazineGalleryItem[];
  recognitions: MagazineRecognition[];
  imageMap?: Record<string, string>;
  exportedAt?: string;
}

const safeJson = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

async function imageUrlToCompactDataUrl(url: string, maxWidth = 960, quality = 0.78): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.fillStyle = '#FAF7F0';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

export async function collectInlinedImageMap(input: Omit<NhipCauExportInput, 'imageMap'>): Promise<Record<string, string>> {
  const urls = new Set<string>();
  input.articles.forEach((a) => {
    if (a.coverImage) urls.add(a.coverImage);
    (a.galleryImages || []).forEach((u) => urls.add(u));
  });
  input.events.forEach((e) => {
    if (e.coverImage) urls.add(e.coverImage);
  });
  input.gallery.forEach((g) => {
    if (g.imageUrl) urls.add(g.imageUrl);
  });
  input.recognitions.forEach((r) => {
    if (r.photoUrl) urls.add(r.photoUrl);
  });

  const entries = await Promise.all(
    Array.from(urls).map(async (u) => [u, await imageUrlToCompactDataUrl(u)] as const)
  );
  return Object.fromEntries(entries);
}

export function buildNhipCauStandaloneHtml(input: NhipCauExportInput): string {
  const imgMap = input.imageMap || {};
  const imageTable: Record<string, string> = {};
  const urlToKey = new Map<string, string>();
  let imgCounter = 0;

  const mapUrl = (u?: string) => {
    if (!u) return '';
    const resolved = imgMap[u] || u;
    if (!resolved.startsWith('data:')) return resolved;
    const existing = urlToKey.get(resolved);
    if (existing) return existing;
    const key = 'i' + imgCounter++;
    urlToKey.set(resolved, '@img:' + key);
    imageTable[key] = resolved;
    return '@img:' + key;
  };
  const exportedAt =
    input.exportedAt ||
    new Date().toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  const published = input.articles.filter((a) => a.status === 'PUBLISHED');
  const articlesPayload = published.map((a) => ({
    ...a,
    coverImage: mapUrl(a.coverImage),
    galleryImages: (a.galleryImages || []).map((g) => mapUrl(g)),
  }));
  const workflowSummary = {
    DRAFT: input.articles.filter((a) => a.status === 'DRAFT').length,
    SUBMITTED: input.articles.filter((a) => a.status === 'SUBMITTED').length,
    REVIEWING: input.articles.filter((a) => a.status === 'REVIEWING').length,
    APPROVED: input.articles.filter((a) => a.status === 'APPROVED').length,
    PUBLISHED: published.length,
  };
  const eventsPayload = input.events.map((e) => ({
    ...e,
    coverImage: mapUrl(e.coverImage),
  }));
  const galleryPayload = input.gallery.map((g) => ({
    ...g,
    imageUrl: mapUrl(g.imageUrl),
  }));
  const recsPayload = input.recognitions.map((r) => ({
    ...r,
    photoUrl: mapUrl(r.photoUrl),
  }));
  const vendorsPayload = input.vendors.map((v, idx) => {
    const meta = getVendorCommunityMeta(v.id, idx);
    return {
      id: v.id,
      factoryName: v.factoryName,
      location: v.location,
      director: v.director,
      linesCount: v.linesCount,
      manpowerActual: v.manpowerActual,
      manpowerPlan: v.manpowerPlanned,
      tagline: meta.tagline,
      intro: meta.intro,
      accentColor: meta.accentColor,
      accentBg: meta.accentBg,
      achievements: meta.achievements,
    };
  });

  const payload = {
    exportedAt,
    images: imageTable,
    vendors: vendorsPayload,
    articles: articlesPayload,
    events: eventsPayload,
    gallery: galleryPayload,
    recognitions: recsPayload,
    workflowSummary,
  };

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NHỊP CẦU OUTSOURCING – Bản Báo Cáo Độc Lập</title>
  <meta name="description" content="Tạp chí cộng đồng nội bộ NHỊP CẦU OUTSOURCING – Kết nối con người, Lan tỏa giá trị (Bản báo cáo độc lập 1 file HTML)" />
  <style>
    :root {
      --navy: #0B192C;
      --navy-light: #152A47;
      --ivory: #FAF7F0;
      --paper: #FFFFFF;
      --cream: #F3EDE0;
      --ink: #14181F;
      --muted: #475569;
      --line: #D4CCB8;
      --line-soft: #E5DEC9;
      --amber: #D97706;
      --amber-dark: #B45309;
      --gold: #FDE68A;
      --crimson: #B91C1C;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--ivory);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.5;
    }
    .font-serif {
      font-family: Georgia, "Times New Roman", "Palatino Linotype", serif;
    }
    .font-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-variant-numeric: tabular-nums;
    }
    img { display: block; max-width: 100%; }
    button, input { font: inherit; }

    /* Top Global Bar */
    .topbar {
      background: var(--navy);
      color: #FFFFFF;
      border-bottom: 3px solid var(--amber);
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .topbar-inner {
      max-width: 1320px;
      margin: 0 auto;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 30px;
      height: 30px;
      border: 1.5px solid var(--gold);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 13px;
      color: var(--gold);
      flex-shrink: 0;
    }
    .brand-title {
      font-weight: 800;
      font-size: 14px;
      letter-spacing: 0.04em;
    }
    .brand-sub {
      font-size: 11px;
      color: #CBD5E1;
    }
    .top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .badge-report {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: rgba(253,230,138,0.16);
      border: 1px solid rgba(253,230,138,0.5);
      color: var(--gold);
      padding: 3px 8px;
    }
    .btn-top {
      background: var(--amber);
      color: #FFFFFF;
      border: none;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-top:hover { background: var(--amber-dark); }
    .btn-outline-light {
      background: transparent;
      color: #FFFFFF;
      border: 1px solid rgba(255,255,255,0.35);
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-outline-light:hover { border-color: #FFFFFF; background: rgba(255,255,255,0.08); }

    .container {
      max-width: 1320px;
      margin: 0 auto;
      padding: 16px;
    }

    /* Masthead */
    .masthead {
      position: relative;
      background: var(--ivory);
      border: 1px solid var(--line);
      border-top: 4px solid var(--navy);
      padding: 20px 24px 16px;
      overflow: hidden;
    }
    .masthead-skyline {
      position: absolute;
      inset: auto 0 0 0;
      width: 100%;
      height: 76px;
      opacity: 0.14;
      pointer-events: none;
    }
    .masthead-grid {
      position: relative;
      display: grid;
      grid-template-columns: 200px 1fr 200px;
      gap: 16px;
      align-items: center;
    }
    .mast-side {
      font-size: 11px;
      color: var(--muted);
    }
    .mast-side strong {
      display: block;
      color: var(--navy);
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .mast-script {
      font-family: Georgia, serif;
      font-style: italic;
      color: var(--navy);
      font-size: 16px;
      margin-top: 4px;
    }
    .mast-center {
      text-align: center;
    }
    .mast-title {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-weight: 800;
      font-size: clamp(28px, 4.2vw, 50px);
      letter-spacing: 0.02em;
      line-height: 1.05;
      color: var(--navy);
    }
    .mast-title span {
      color: var(--amber);
    }
    .mast-subtitle {
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--ink);
    }
    .mast-subtitle::before, .mast-subtitle::after {
      content: "";
      height: 1px;
      width: 38px;
      background: var(--line);
    }
    .mast-right {
      text-align: right;
    }
    .demo-tag {
      display: inline-block;
      margin-top: 6px;
      padding: 2px 7px;
      border: 1px solid #F59E0B;
      background: #FEF3C7;
      color: #92400E;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
    }

    /* Executive KPI strip */
    .report-strip {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .kpi-box {
      background: var(--paper);
      border: 1px solid var(--line);
      padding: 10px 12px;
    }
    .kpi-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .kpi-val {
      font-size: 20px;
      font-weight: 800;
      color: var(--navy);
      margin-top: 2px;
    }

    /* Category Bar */
    .catbar {
      margin-top: 12px;
      background: var(--paper);
      border: 1px solid var(--line);
      padding: 6px 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .cat-list {
      display: flex;
      align-items: center;
      gap: 4px;
      overflow-x: auto;
      padding-bottom: 2px;
      max-width: 100%;
    }
    .cat-btn {
      border: none;
      background: transparent;
      color: #334155;
      font-size: 12px;
      font-weight: 600;
      padding: 7px 11px;
      white-space: nowrap;
      cursor: pointer;
    }
    .cat-btn:hover { background: var(--ivory); color: var(--navy); }
    .cat-btn.active { background: var(--navy); color: #FFFFFF; }
    .search-box {
      display: flex;
      align-items: center;
      border: 1px solid var(--line);
      background: var(--ivory);
      padding: 4px 8px;
      gap: 6px;
    }
    .search-box input {
      border: none;
      background: transparent;
      outline: none;
      font-size: 12px;
      width: 180px;
      color: var(--ink);
    }

    /* Layout Grids */
    .section { margin-top: 16px; }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.85fr 1fr 0.95fr;
      gap: 14px;
      align-items: stretch;
    }
    .mid-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr) 1.3fr;
      gap: 14px;
      align-items: stretch;
    }
    .bot-grid {
      display: grid;
      grid-template-columns: 1fr 1.6fr 0.95fr;
      gap: 14px;
      align-items: stretch;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }

    /* Panel */
    .panel {
      background: var(--paper);
      border: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .panel-hd {
      padding: 9px 12px;
      border-bottom: 1px solid var(--line-soft);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: #FDFBF7;
    }
    .panel-hd.amber { background: var(--amber); color: #FFFFFF; border-bottom-color: var(--amber-dark); }
    .panel-hd.navy { background: var(--navy); color: #FFFFFF; border-bottom-color: var(--navy); }
    .panel-hd.gold { background: #FEF3C7; border-bottom-color: #FCD34D; color: #78350F; }
    .panel-title {
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0;
    }
    .link-btn {
      border: none;
      background: transparent;
      color: var(--navy);
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      padding: 0;
    }
    .link-btn:hover { color: var(--amber-dark); text-decoration: underline; }
    .link-btn.light { color: var(--gold); }

    /* Hero Carousel */
    .hero-carousel {
      position: relative;
      background: var(--navy);
      min-height: 360px;
      border: 1px solid var(--navy);
      overflow: hidden;
      cursor: pointer;
    }
    .hero-carousel img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      position: absolute;
      inset: 0;
    }
    .hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(11,25,44,0.08) 0%, rgba(11,25,44,0.38) 52%, rgba(11,25,44,0.88) 100%);
    }
    .hero-content {
      position: relative;
      z-index: 2;
      height: 100%;
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      color: #FFFFFF;
    }
    .hero-kicker {
      display: inline-block;
      align-self: flex-start;
      background: var(--crimson);
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 4px 10px;
      margin-bottom: 10px;
    }
    .hero-headline {
      margin: 0;
      font-family: Georgia, serif;
      font-size: clamp(22px, 2.5vw, 32px);
      line-height: 1.15;
      font-weight: 700;
      max-width: 92%;
    }
    .hero-summary {
      margin: 8px 0 14px;
      font-size: 13px;
      color: #E2E8F0;
      max-width: 85%;
    }
    .hero-cta {
      align-self: flex-start;
      background: rgba(11,25,44,0.72);
      border: 1px solid #FFFFFF;
      color: #FFFFFF;
      padding: 7px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .hero-cta:hover { background: var(--amber); border-color: var(--amber); }
    .hero-nav {
      position: absolute;
      bottom: 18px;
      right: 18px;
      z-index: 3;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .hero-dot {
      width: 9px;
      height: 9px;
      border: 1px solid #FFFFFF;
      background: rgba(255,255,255,0.35);
      cursor: pointer;
      padding: 0;
    }
    .hero-dot.active { background: var(--gold); border-color: var(--gold); width: 22px; }
    .hero-arrow {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 3;
      background: rgba(11,25,44,0.62);
      color: #FFFFFF;
      border: 1px solid rgba(255,255,255,0.35);
      width: 30px;
      height: 30px;
      cursor: pointer;
      font-weight: 800;
    }
    .hero-arrow.prev { left: 10px; }
    .hero-arrow.next { right: 10px; }

    /* 7 Vendors Grid */
    .vendor-grid {
      padding: 12px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      flex: 1;
      align-content: center;
    }
    .vendor-card {
      border: 1px solid var(--line);
      background: #FFFFFF;
      padding: 12px 6px;
      text-align: center;
      cursor: pointer;
      transition: transform 0.12s ease, border-color 0.12s ease;
    }
    .vendor-card:hover {
      border-color: var(--navy);
      transform: translateY(-1px);
    }
    .vendor-card.span-3 {
      grid-column: span 3;
    }
    .vendor-code {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.03em;
    }
    .vendor-loc {
      font-size: 10px;
      color: var(--muted);
      margin-top: 2px;
    }

    /* Events List */
    .event-list {
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }
    .event-item {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      border-bottom: 1px solid var(--line-soft);
      padding-bottom: 10px;
    }
    .event-item:last-child { border-bottom: none; padding-bottom: 0; }
    .date-tile {
      width: 44px;
      flex-shrink: 0;
      text-align: center;
      border: 1px solid var(--line);
      background: #FFFFFF;
    }
    .date-mon {
      background: var(--crimson);
      color: #FFFFFF;
      font-size: 9px;
      font-weight: 800;
      padding: 2px 0;
      text-transform: uppercase;
    }
    .date-day {
      font-size: 17px;
      font-weight: 800;
      line-height: 1.25;
      padding: 2px 0;
      color: var(--ink);
    }
    .event-info { flex: 1; min-width: 0; }
    .event-name {
      font-size: 12px;
      font-weight: 700;
      color: var(--navy);
      cursor: pointer;
    }
    .event-name:hover { color: var(--amber-dark); text-decoration: underline; }
    .event-loc { font-size: 11px; color: var(--muted); margin-top: 2px; }
    .btn-reg {
      margin-top: 5px;
      background: var(--navy);
      color: #FFFFFF;
      border: none;
      padding: 4px 10px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-reg.done { background: #15803D; }

    /* Article Card */
    .art-card {
      background: var(--paper);
      border: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      cursor: pointer;
    }
    .art-card:hover .art-title { color: var(--amber-dark); }
    .art-thumb {
      width: 100%;
      height: 142px;
      object-fit: cover;
      border-bottom: 1px solid var(--line-soft);
    }
    .art-body {
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .art-meta {
      font-size: 10px;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 4px;
    }
    .art-vendor {
      font-weight: 800;
      color: var(--navy);
    }
    .art-title {
      margin: 0 0 6px;
      font-family: Georgia, serif;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.25;
      color: var(--ink);
    }
    .art-summary {
      margin: 0 0 10px;
      font-size: 12px;
      color: var(--muted);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }
    .art-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: var(--muted);
      border-top: 1px solid var(--line-soft);
      padding-top: 7px;
    }

    /* Gallery Preview */
    .gal-grid-2 {
      padding: 10px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      flex: 1;
    }
    .gal-thumb-btn {
      padding: 0;
      border: 1px solid var(--line);
      background: #EEE;
      cursor: pointer;
      overflow: hidden;
      aspect-ratio: 4 / 3;
    }
    .gal-thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.2s ease;
    }
    .gal-thumb-btn:hover img { transform: scale(1.04); }
    .gal-full-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      padding: 14px;
    }
    .gal-card {
      border: 1px solid var(--line);
      background: #FFFFFF;
      cursor: pointer;
      overflow: hidden;
    }
    .gal-card img { width: 100%; height: 155px; object-fit: cover; }
    .gal-cap { padding: 8px 10px; font-size: 11px; }

    /* Vendor Pills */
    .pill-row {
      display: flex;
      gap: 5px;
      flex-wrap: wrap;
      padding: 10px 12px 6px;
    }
    .vpill {
      border: 1px solid var(--line);
      background: var(--ivory);
      color: var(--navy);
      padding: 3px 9px;
      font-size: 10px;
      font-weight: 800;
      cursor: pointer;
    }
    .vpill.active {
      background: var(--navy);
      color: #FFFFFF;
      border-color: var(--navy);
    }

    /* Spotlight Recognition */
    .spotlight-box {
      padding: 16px 14px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 1;
      background: linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%);
      cursor: pointer;
    }
    .trophy-svg { width: 54px; height: 54px; margin-bottom: 8px; }
    .spot-cat { font-size: 11px; font-weight: 700; color: #92400E; text-transform: uppercase; letter-spacing: 0.06em; }
    .spot-name {
      margin-top: 6px;
      background: var(--amber);
      color: #FFFFFF;
      font-weight: 800;
      font-size: 14px;
      padding: 4px 14px;
      letter-spacing: 0.04em;
    }
    .spot-desc { font-size: 11px; color: var(--muted); margin-top: 8px; max-width: 240px; }

    /* Editorial Workflow Summary Note */
    .wf-bar {
      margin-top: 14px;
      background: #FFFFFF;
      border: 1px solid var(--line);
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 11px;
    }
    .wf-steps { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .wf-chip {
      padding: 3px 8px;
      border: 1px solid var(--line);
      background: var(--ivory);
      font-weight: 700;
      color: var(--navy);
    }
    .wf-chip.pub { background: #DCFCE7; border-color: #86EFAC; color: #166534; }

    /* Footer */
    .footer {
      margin-top: 20px;
      background: var(--navy);
      color: #FFFFFF;
      border-top: 3px solid var(--amber);
    }
    .footer-inner {
      max-width: 1320px;
      margin: 0 auto;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .footer-slogan {
      font-family: Georgia, serif;
      font-style: italic;
      color: var(--gold);
      font-size: 15px;
    }
    .footer-brand {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.1em;
    }
    .footer-pillars {
      display: flex;
      gap: 14px;
      font-size: 11px;
      color: #CBD5E1;
      font-weight: 600;
    }

    /* Modals */
    .modal-bg {
      position: fixed;
      inset: 0;
      background: rgba(11,25,44,0.72);
      z-index: 100;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-bg.open { display: flex; }
    .modal {
      background: var(--ivory);
      border: 2px solid var(--navy);
      max-width: 780px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 24px 60px rgba(0,0,0,0.4);
    }
    .modal-hd {
      background: var(--navy);
      color: #FFFFFF;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    .modal-close {
      background: transparent;
      border: 1px solid rgba(255,255,255,0.4);
      color: #FFFFFF;
      padding: 2px 9px;
      cursor: pointer;
      font-weight: 700;
    }
    .modal-body { padding: 18px 20px; }
    .modal-cover {
      width: 100%;
      max-height: 360px;
      object-fit: cover;
      border: 1px solid var(--line);
      margin-bottom: 14px;
    }
    .article-p { font-size: 14px; color: #1E293B; line-height: 1.72; margin: 0 0 12px; }
    .comment-box {
      border-top: 1px solid var(--line);
      margin-top: 16px;
      padding-top: 12px;
    }
    .comment-item {
      background: #FFFFFF;
      border: 1px solid var(--line-soft);
      padding: 8px 10px;
      margin-bottom: 8px;
      font-size: 12px;
    }
    .progress-track {
      height: 8px;
      background: #E2E8F0;
      border: 1px solid var(--line);
      overflow: hidden;
      margin-top: 6px;
    }
    .progress-fill { height: 100%; background: var(--amber); }

    /* Responsive */
    @media (max-width: 1120px) {
      .hero-grid { grid-template-columns: 1fr 1fr; }
      .hero-carousel { grid-column: span 2; }
      .mid-grid { grid-template-columns: repeat(2, 1fr); }
      .bot-grid { grid-template-columns: 1fr; }
      .gal-full-grid { grid-template-columns: repeat(2, 1fr); }
      .report-strip { grid-template-columns: repeat(3, 1fr); }
    }
    @media (max-width: 720px) {
      .masthead-grid { grid-template-columns: 1fr; text-align: center; }
      .mast-right { text-align: center; }
      .hero-grid { grid-template-columns: 1fr; }
      .hero-carousel { grid-column: span 1; min-height: 290px; }
      .mid-grid { grid-template-columns: 1fr; }
      .cards-grid { grid-template-columns: 1fr; }
      .gal-full-grid { grid-template-columns: 1fr; }
      .report-strip { grid-template-columns: repeat(2, 1fr); }
      .search-box input { width: 120px; }
    }
    @media print {
      .topbar, .catbar, .hero-arrow, .hero-nav, .modal-bg, .no-print { display: none !important; }
      body { background: #FFFFFF; }
      .container { max-width: 100%; padding: 0; }
      .panel, .art-card, .masthead { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-mark">V3</div>
        <div>
          <div class="brand-title">VENDOR 360° &bull; NHỊP CẦU OUTSOURCING</div>
          <div class="brand-sub">Bản trình bày độc lập 1 file HTML — Hoạt động offline không cần máy chủ</div>
        </div>
      </div>
      <div class="top-actions">
        <span class="badge-report">DEMO DATA &bull; Xuất ngày ${exportedAt}</span>
        <button class="btn-outline-light" onclick="openModal('gallery')">Thư viện Ảnh</button>
        <button class="btn-outline-light" onclick="openModal('recognition')">Bảng Vinh Danh</button>
        <button class="btn-top" onclick="window.print()">In / Lưu PDF</button>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- MASTHEAD -->
    <section class="masthead">
      <svg class="masthead-skyline" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 100V68h48V46h42v22h36V36h58v32h32V52h46v16h54V28h72v40h40V58h55v10h42V38h60v30h45V48h52v20h48V32h68v36h44V54h48v14h40V42h64v26h38V50h58v50Z" fill="#0B192C" />
        <rect x="134" y="20" width="8" height="18" fill="#0B192C" />
        <rect x="520" y="16" width="9" height="22" fill="#0B192C" />
        <rect x="920" y="18" width="8" height="24" fill="#0B192C" />
      </svg>
      <div class="masthead-grid">
        <div class="mast-side">
          <strong>Outsourcing Group Vietnam</strong>
          <div class="mast-script">Cùng nhau vươn xa hơn!</div>
        </div>
        <div class="mast-center">
          <h1 class="mast-title">NHỊP CẦU <span>OUTSOURCING</span></h1>
          <div class="mast-subtitle">Kết nối con người – Lan tỏa giá trị</div>
        </div>
        <div class="mast-side mast-right">
          <strong class="font-mono">Số 12 | Tháng 12/2026</strong>
          <div class="mast-script">One Team – One Family</div>
          <span class="demo-tag">DEMO DATA</span>
        </div>
      </div>
    </section>

    <!-- EXECUTIVE SNAPSHOT STRIP -->
    <section class="report-strip" aria-label="Tổng quan nhanh báo cáo">
      <div class="kpi-box">
        <div class="kpi-label">Cộng đồng Vendor</div>
        <div class="kpi-val font-mono" id="kpi-vendors">7</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Bài viết xuất bản</div>
        <div class="kpi-val font-mono" id="kpi-articles">0</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Sự kiện cộng đồng</div>
        <div class="kpi-val font-mono" id="kpi-events">0</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Ảnh trong thư viện</div>
        <div class="kpi-val font-mono" id="kpi-gallery">0</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Gương mặt vinh danh</div>
        <div class="kpi-val font-mono" id="kpi-recs">0</div>
      </div>
    </section>

    <!-- CATEGORY NAV -->
    <nav class="catbar" aria-label="Chuyên mục NHỊP CẦU">
      <div class="cat-list" id="cat-list"></div>
      <div class="search-box no-print">
        <span style="font-size:12px;color:#64748B;">&#128269;</span>
        <input id="search-input" type="text" placeholder="Tìm bài viết, Vendor..." oninput="handleSearch(this.value)" />
      </div>
    </nav>

    <!-- MAIN DYNAMIC VIEW -->
    <div id="app-view"></div>

    <!-- WORKFLOW SUMMARY -->
    <section class="wf-bar">
      <div>
        <strong style="color:#0B192C;">Quy trình Tòa soạn tích hợp trong hệ thống VENDOR 360°:</strong>
        <span style="color:#475569;">Phân quyền Group Admin &bull; Vendor Admin &bull; Employee (dùng chung tài khoản &amp; dữ liệu 7 Vendor).</span>
      </div>
      <div class="wf-steps font-mono" id="wf-steps"></div>
    </section>
  </main>

  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-slogan">“Kết nối hôm nay – Vững mạnh ngày mai.”</div>
      <div class="footer-brand">OUTSOURCING GROUP – 7 VENDORS – ONE TEAM</div>
      <div class="footer-pillars">
        <span>Đoàn kết</span>
        <span>Sáng tạo</span>
        <span>Phát triển</span>
        <span>Thịnh vượng</span>
      </div>
    </div>
  </footer>

  <!-- GENERIC MODAL -->
  <div class="modal-bg" id="modal-bg" onclick="if(event.target===this)closeModal()">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-hd">
        <strong id="modal-title" style="font-size:13px;">Chi tiết</strong>
        <button class="modal-close" onclick="closeModal()">Đóng &times;</button>
      </div>
      <div class="modal-body" id="modal-body"></div>
    </div>
  </div>

  <script>
    const DATA = ${safeJson(payload)};

    function resolveImg(val) {
      if (!val) return '';
      if (typeof val === 'string' && val.startsWith('@img:')) {
        return (DATA.images && DATA.images[val.slice(5)]) || '';
      }
      return val;
    }
    DATA.articles.forEach(a => {
      a.coverImage = resolveImg(a.coverImage);
      if (Array.isArray(a.galleryImages)) a.galleryImages = a.galleryImages.map(resolveImg);
    });
    DATA.events.forEach(e => { e.coverImage = resolveImg(e.coverImage); });
    DATA.gallery.forEach(g => { g.imageUrl = resolveImg(g.imageUrl); });
    DATA.recognitions.forEach(r => { r.photoUrl = resolveImg(r.photoUrl); });

    const CATEGORIES = [
      { id: 'trang-chu', label: 'Trang chủ' },
      { id: 'hoat-dong-ket-noi', label: 'Hoạt động kết nối' },
      { id: 'guong-mat', label: 'Gương mặt Outsourcing' },
      { id: 'sinh-nhat', label: 'Sinh nhật & Chúc mừng' },
      { id: 'vi-cong-dong', label: 'Vì cộng đồng' },
      { id: 'van-hoa-an-toan', label: 'Văn hóa & An toàn' },
      { id: 'khoanh-khac-dep', label: 'Khoảnh khắc đẹp' },
      { id: 'chia-se-hoc-hoi', label: 'Chia sẻ & Học hỏi' },
      { id: 'su-kien-sap-toi', label: 'Sự kiện sắp tới' }
    ];

    const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c.label]));
    let activeCat = 'trang-chu';
    let searchQuery = '';
    let newsVendor = 'ALL';
    let galVendor = 'ALL';
    let slideIdx = 0;
    const likedIds = new Set();
    const regEventIds = new Set();
    const localComments = {};

    function esc(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function fmtDate(iso) {
      const p = String(iso || '').split('-');
      if (p.length !== 3) return { mon: 'DEC', day: '--' };
      const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
      return { mon: months[Number(p[1]) - 1] || 'DEC', day: p[2] };
    }

    function renderKpis() {
      document.getElementById('kpi-vendors').textContent = DATA.vendors.length;
      document.getElementById('kpi-articles').textContent = DATA.articles.length;
      document.getElementById('kpi-events').textContent = DATA.events.length;
      document.getElementById('kpi-gallery').textContent = DATA.gallery.length;
      document.getElementById('kpi-recs').textContent = DATA.recognitions.length;
      const wf = DATA.workflowSummary;
      document.getElementById('wf-steps').innerHTML = [
        ['DRAFT', wf.DRAFT, ''],
        ['SUBMITTED', wf.SUBMITTED, ''],
        ['REVIEWING', wf.REVIEWING, ''],
        ['APPROVED', wf.APPROVED, ''],
        ['PUBLISHED', wf.PUBLISHED, 'pub'],
      ].map(([k, v, cls]) => '<span class="wf-chip ' + cls + '">' + k + ': ' + v + '</span>').join('<span>&rarr;</span>');
    }

    function renderCats() {
      document.getElementById('cat-list').innerHTML = CATEGORIES.map(c =>
        '<button class="cat-btn ' + (activeCat === c.id ? 'active' : '') + '" onclick="selectCat(\\'' + c.id + '\\')">' + esc(c.label) + '</button>'
      ).join('');
    }

    function selectCat(id) {
      activeCat = id;
      renderCats();
      renderView();
    }

    function handleSearch(val) {
      searchQuery = val.trim().toLowerCase();
      renderView();
    }

    function setNewsVendor(v) {
      newsVendor = v;
      renderView();
    }

    function setSlide(i) {
      const slides = getFeatured();
      slideIdx = (i + slides.length) % slides.length;
      renderView();
    }

    function getFeatured() {
      const f = DATA.articles.filter(a => a.featured);
      return f.length ? f : DATA.articles.slice(0, 3);
    }

    function matchesSearch(a) {
      if (!searchQuery) return true;
      const hay = (a.title + ' ' + a.summary + ' ' + a.vendorId + ' ' + (a.authorName || '')).toLowerCase();
      return hay.includes(searchQuery);
    }

    function articleCardHtml(a, badgeText) {
      const likeCount = (a.likes ? a.likes.length : 0) + (likedIds.has(a.id) ? 1 : 0);
      const cmtCount = (a.comments ? a.comments.length : 0) + ((localComments[a.id] || []).length);
      return '<article class="art-card" onclick="openArticle(\\'' + esc(a.id) + '\\')">' +
        '<div style="position:relative;">' +
          '<img class="art-thumb" src="' + esc(a.coverImage) + '" alt="' + esc(a.title) + '" />' +
          (badgeText ? '<span style="position:absolute;top:8px;left:8px;background:#0B192C;color:#FFFFFF;font-size:10px;font-weight:700;padding:2px 7px;">' + esc(badgeText) + '</span>' : '') +
        '</div>' +
        '<div class="art-body">' +
          '<div class="art-meta"><span class="art-vendor">' + esc(a.vendorId === 'ALL' ? '7 VENDOR' : a.vendorId) + '</span><span class="font-mono">' + esc(a.publishedDate) + '</span></div>' +
          '<h3 class="art-title">' + esc(a.title) + '</h3>' +
          '<p class="art-summary">' + esc(a.summary) + '</p>' +
          '<div class="art-foot"><span>&#9829; ' + likeCount + ' &nbsp; &#128172; ' + cmtCount + '</span><strong style="color:#0B192C;">Đọc tiếp &rarr;</strong></div>' +
        '</div>' +
      '</article>';
    }

    function renderHome() {
      const slides = getFeatured();
      const s = slides[slideIdx % slides.length] || slides[0];
      const highlightIds = ['guong-mat', 'vi-cong-dong', 'van-hoa-an-toan', 'khoanh-khac-dep'];
      const highlightCards = highlightIds.map(cid => {
        const art = DATA.articles.find(a => a.category === cid && matchesSearch(a));
        return art ? articleCardHtml(art, CAT_MAP[cid]) : '';
      }).join('');

      const learningArt = DATA.articles.find(a => a.category === 'chia-se-hoc-hoi' && matchesSearch(a)) || DATA.articles[0];
      const newsList = DATA.articles.filter(a => (newsVendor === 'ALL' || a.vendorId === newsVendor) && matchesSearch(a)).slice(0, 3);
      const spot = DATA.recognitions.find(r => r.isSpotlight) || DATA.recognitions[0];

      const vendorTiles = DATA.vendors.map((v, idx) =>
        '<div class="vendor-card ' + (idx === 6 ? 'span-3' : '') + '" onclick="openVendor(\\'' + esc(v.id) + '\\')">' +
          '<div class="vendor-code" style="color:' + esc(v.accentColor) + ';">' + esc(v.id) + '</div>' +
          '<div class="vendor-loc">' + esc(v.location.split(',')[0]) + '</div>' +
        '</div>'
      ).join('');

      const eventRows = DATA.events.slice(0, 3).map(ev => {
        const d = fmtDate(ev.date);
        const reg = regEventIds.has(ev.id);
        return '<div class="event-item">' +
          '<div class="date-tile"><div class="date-mon">' + d.mon + '</div><div class="date-day font-mono">' + d.day + '</div></div>' +
          '<div class="event-info">' +
            '<div class="event-name" onclick="openEvent(\\'' + esc(ev.id) + '\\')">' + esc(ev.title) + '</div>' +
            '<div class="event-loc">&#128205; ' + esc(ev.location) + '</div>' +
            '<button class="btn-reg ' + (reg ? 'done' : '') + '" onclick="toggleReg(\\'' + esc(ev.id) + '\\')">' + (reg ? 'Đã đăng ký &#10003;' : 'Đăng ký ngay') + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      const galPreview = DATA.gallery.slice(0, 4).map((g, i) =>
        '<button class="gal-thumb-btn" onclick="openLightbox(' + i + ')" title="' + esc(g.caption) + '">' +
          '<img src="' + esc(g.imageUrl) + '" alt="' + esc(g.caption) + '" />' +
        '</button>'
      ).join('');

      return '<section class="section hero-grid">' +
        '<div class="hero-carousel" onclick="openArticle(\\'' + esc(s.id) + '\\')">' +
          '<img src="' + esc(s.coverImage) + '" alt="' + esc(s.title) + '" />' +
          '<div class="hero-scrim"></div>' +
          '<button class="hero-arrow prev no-print" onclick="event.stopPropagation();setSlide(' + (slideIdx - 1) + ')">&lsaquo;</button>' +
          '<button class="hero-arrow next no-print" onclick="event.stopPropagation();setSlide(' + (slideIdx + 1) + ')">&rsaquo;</button>' +
          '<div class="hero-content">' +
            '<span class="hero-kicker">Câu chuyện nổi bật</span>' +
            '<h2 class="hero-headline">' + esc(s.title) + '</h2>' +
            '<p class="hero-summary">' + esc(s.summary) + '</p>' +
            '<button class="hero-cta" onclick="event.stopPropagation();openArticle(\\'' + esc(s.id) + '\\')">Xem chi tiết &rarr;</button>' +
          '</div>' +
          '<div class="hero-nav no-print">' + slides.map((_, idx) => '<button class="hero-dot ' + (idx === slideIdx % slides.length ? 'active' : '') + '" onclick="event.stopPropagation();setSlide(' + idx + ')"></button>').join('') + '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-hd gold"><h3 class="panel-title">&#11088; 7 VENDOR – Một Cộng Đồng</h3></div>' +
          '<div class="vendor-grid">' + vendorTiles + '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-hd amber"><h3 class="panel-title">&#128226; Sự Kiện Sắp Tới</h3></div>' +
          '<div class="event-list">' + eventRows + '</div>' +
          '<div style="padding:0 12px 10px;text-align:right;"><button class="link-btn" onclick="selectCat(\\'su-kien-sap-toi\\')">Xem lịch đầy đủ &rarr;</button></div>' +
        '</div>' +
      '</section>' +

      '<section class="section mid-grid">' +
        highlightCards +
        '<div class="panel">' +
          '<div class="panel-hd navy"><h3 class="panel-title">&#128247; Ảnh Gallery</h3><button class="link-btn light no-print" onclick="openModal(\\'gallery\\')">Xem thêm &rarr;</button></div>' +
          '<div class="gal-grid-2">' + galPreview + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section bot-grid">' +
        '<div class="panel">' +
          '<div class="panel-hd gold"><h3 class="panel-title">&#128214; Chia sẻ &amp; Học hỏi</h3></div>' +
          '<div style="padding:10px;">' + (learningArt ? articleCardHtml(learningArt, '') : '') + '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-hd gold"><h3 class="panel-title">&#128240; Bản Tin Từ 7 Vendor</h3></div>' +
          '<div class="pill-row">' +
            '<button class="vpill ' + (newsVendor === 'ALL' ? 'active' : '') + '" onclick="setNewsVendor(\\'ALL\\')">Tất cả</button>' +
            DATA.vendors.map(v => '<button class="vpill ' + (newsVendor === v.id ? 'active' : '') + '" onclick="setNewsVendor(\\'' + esc(v.id) + '\\')">' + esc(v.id) + '</button>').join('') +
          '</div>' +
          '<div style="padding:8px 12px 12px;display:flex;flex-direction:column;gap:8px;flex:1;">' +
            (newsList.length ? newsList.map(a =>
              '<div onclick="openArticle(\\'' + esc(a.id) + '\\')" style="display:flex;gap:10px;border:1px solid #E5DEC9;padding:8px;cursor:pointer;background:#FDFBF7;">' +
                '<img src="' + esc(a.coverImage) + '" alt="" style="width:92px;height:66px;object-fit:cover;flex-shrink:0;" />' +
                '<div style="min-width:0;">' +
                  '<div style="font-size:10px;font-weight:800;color:#0B192C;">' + esc(a.vendorId === 'ALL' ? '7 VENDOR' : a.vendorId) + ' &bull; ' + esc(a.publishedDate) + '</div>' +
                  '<div style="font-family:Georgia,serif;font-weight:700;font-size:13px;margin:2px 0;">' + esc(a.title) + '</div>' +
                  '<div style="font-size:11px;color:#475569;">' + esc(a.summary.slice(0, 92)) + '...</div>' +
                '</div>' +
              '</div>'
            ).join('') : '<div style="font-size:12px;color:#64748B;padding:18px;text-align:center;">Chưa có tin phù hợp bộ lọc.</div>') +
          '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-hd gold"><h3 class="panel-title">&#127942; Bảng Vinh Danh</h3><button class="link-btn no-print" onclick="openModal(\\'recognition\\')">Tất cả &rarr;</button></div>' +
          (spot ? '<div class="spotlight-box" onclick="openModal(\\'recognition\\')">' +
            '<svg class="trophy-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M18 10h28v16c0 9-6 16-14 16s-14-7-14-16V10Z" fill="#F59E0B" stroke="#B45309" stroke-width="2"/><path d="M18 16H10c0 9 4 14 10 14M46 16h8c0 9-4 14-10 14" fill="none" stroke="#B45309" stroke-width="3"/><rect x="28" y="42" width="8" height="8" fill="#B45309"/><rect x="20" y="50" width="24" height="6" rx="1" fill="#0B192C"/></svg>' +
            '<div class="spot-cat">' + esc(spot.category) + ' &bull; ' + esc(spot.period) + '</div>' +
            '<div class="spot-name">' + esc(spot.honoreeName) + '</div>' +
            '<div class="spot-desc">' + esc(spot.achievement) + '</div>' +
          '</div>' : '') +
        '</div>' +
      '</section>';
    }

    function renderEventsView() {
      return '<section class="section panel"><div class="panel-hd amber"><h3 class="panel-title">Lịch Sự Kiện Outsourcing Group</h3></div>' +
        '<div style="padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px;">' +
        DATA.events.map(ev => {
          const d = fmtDate(ev.date);
          const reg = regEventIds.has(ev.id);
          const cnt = (ev.registeredUserIds ? ev.registeredUserIds.length : 0) + (reg ? 1 : 0);
          const pct = Math.min(100, Math.round((cnt / Math.max(1, ev.participantLimit)) * 100));
          return '<div class="panel">' +
            '<img src="' + esc(ev.coverImage) + '" alt="' + esc(ev.title) + '" style="width:100%;height:155px;object-fit:cover;" />' +
            '<div style="padding:12px;display:flex;flex-direction:column;flex:1;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:700;color:#B45309;text-transform:uppercase;"><span>' + esc(ev.category) + '</span><span>' + d.day + ' ' + d.mon + '</span></div>' +
              '<h3 class="font-serif" style="margin:4px 0 6px;font-size:16px;color:#0B192C;cursor:pointer;" onclick="openEvent(\\'' + esc(ev.id) + '\\')">' + esc(ev.title) + '</h3>' +
              '<div style="font-size:12px;color:#475569;margin-bottom:8px;">&#128205; ' + esc(ev.location) + ' &bull; &#128336; ' + esc(ev.timeRange) + '</div>' +
              '<p style="font-size:12px;color:#334155;margin:0 0 10px;flex:1;">' + esc(ev.description) + '</p>' +
              '<div style="font-size:11px;display:flex;justify-content:space-between;"><span>Đã đăng ký</span><strong class="font-mono">' + cnt + '/' + ev.participantLimit + '</strong></div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
              '<div style="margin-top:10px;display:flex;gap:8px;">' +
                '<button class="btn-reg ' + (reg ? 'done' : '') + '" style="flex:1;padding:7px;" onclick="toggleReg(\\'' + esc(ev.id) + '\\')">' + (reg ? 'Đã đăng ký &#10003;' : 'Đăng ký tham gia') + '</button>' +
                '<button class="vpill" onclick="openEvent(\\'' + esc(ev.id) + '\\')">Chi tiết</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
        '</div></section>';
    }

    function renderCategoryView() {
      const list = DATA.articles.filter(a => a.category === activeCat && matchesSearch(a));
      return '<section class="section panel"><div class="panel-hd navy"><h3 class="panel-title">' + esc(CAT_MAP[activeCat]) + ' (' + list.length + ')</h3><button class="link-btn light" onclick="selectCat(\\'trang-chu\\')">&larr; Về Trang chủ</button></div>' +
        '<div style="padding:14px;">' +
        (list.length ? '<div class="cards-grid">' + list.map(a => articleCardHtml(a, '')).join('') + '</div>'
          : '<div style="padding:36px;text-align:center;color:#64748B;">Chưa có bài viết trong chuyên mục này.</div>') +
        '</div></section>';
    }

    function renderView() {
      const root = document.getElementById('app-view');
      if (activeCat === 'trang-chu') {
        if (searchQuery) {
          const hits = DATA.articles.filter(matchesSearch);
          root.innerHTML = '<section class="section panel"><div class="panel-hd navy"><h3 class="panel-title">Kết quả tìm kiếm “' + esc(searchQuery) + '” (' + hits.length + ')</h3></div><div style="padding:14px;">' +
            (hits.length ? '<div class="cards-grid">' + hits.map(a => articleCardHtml(a, CAT_MAP[a.category])).join('') + '</div>' : '<p style="text-align:center;color:#64748B;">Không tìm thấy bài viết phù hợp.</p>') +
            '</div></section>';
          return;
        }
        root.innerHTML = renderHome();
      } else if (activeCat === 'su-kien-sap-toi') {
        root.innerHTML = renderEventsView();
      } else {
        root.innerHTML = renderCategoryView();
      }
    }

    function toggleReg(evId) {
      if (regEventIds.has(evId)) regEventIds.delete(evId);
      else regEventIds.add(evId);
      renderView();
    }

    function toggleLike(id) {
      if (likedIds.has(id)) likedIds.delete(id);
      else likedIds.add(id);
      openArticle(id);
      renderView();
    }

    function addComment(id) {
      const input = document.getElementById('cmt-input');
      const txt = input ? input.value.trim() : '';
      if (!txt) return;
      if (!localComments[id]) localComments[id] = [];
      localComments[id].push({
        authorName: 'Người xem báo cáo',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        text: txt
      });
      openArticle(id);
      renderView();
    }

    function openArticle(id) {
      const a = DATA.articles.find(x => x.id === id);
      if (!a) return;
      const likeCount = (a.likes ? a.likes.length : 0) + (likedIds.has(id) ? 1 : 0);
      const allComments = (a.comments || []).concat(localComments[id] || []);
      document.getElementById('modal-title').textContent = (CAT_MAP[a.category] || 'Bài viết') + ' • ' + (a.vendorId === 'ALL' ? '7 VENDOR' : a.vendorId);
      document.getElementById('modal-body').innerHTML =
        '<img class="modal-cover" src="' + esc(a.coverImage) + '" alt="' + esc(a.title) + '" />' +
        '<div style="font-size:11px;color:#475569;margin-bottom:6px;">' + esc(a.authorName) + ' (' + esc(a.authorRole) + ') &bull; <span class="font-mono">' + esc(a.publishedDate) + '</span> &bull; ' + (a.readTimeMin || 3) + ' phút đọc</div>' +
        '<h2 class="font-serif" style="margin:0 0 12px;font-size:24px;color:#0B192C;line-height:1.2;">' + esc(a.title) + '</h2>' +
        '<p style="font-size:14px;font-weight:600;color:#334155;border-left:3px solid #D97706;padding-left:10px;margin:0 0 14px;">' + esc(a.summary) + '</p>' +
        (a.content || []).map(p => '<p class="article-p">' + esc(p) + '</p>').join('') +
        '<div class="no-print" style="display:flex;gap:8px;margin-top:12px;">' +
          '<button class="btn-reg ' + (likedIds.has(id) ? 'done' : '') + '" onclick="toggleLike(\\'' + esc(id) + '\\')">&#9829; Thích (' + likeCount + ')</button>' +
        '</div>' +
        '<div class="comment-box">' +
          '<strong style="font-size:12px;color:#0B192C;">Bình luận (' + allComments.length + ')</strong>' +
          '<div style="margin-top:8px;">' +
            (allComments.map(c => '<div class="comment-item"><strong>' + esc(c.authorName) + '</strong> <span style="color:#64748B;font-size:10px;">' + esc(c.timestamp) + '</span><div style="margin-top:2px;">' + esc(c.text) + '</div></div>').join('') || '<div style="font-size:12px;color:#64748B;">Chưa có bình luận.</div>') +
          '</div>' +
          '<div class="no-print" style="display:flex;gap:6px;margin-top:8px;">' +
            '<input id="cmt-input" placeholder="Ghi chú / lời chúc thử (chỉ lưu tạm trên trình duyệt)..." style="flex:1;border:1px solid #D4CCB8;padding:6px 10px;font-size:12px;background:#FFFFFF;" />' +
            '<button class="btn-top" onclick="addComment(\\'' + esc(id) + '\\')">Gửi</button>' +
          '</div>' +
        '</div>';
      document.getElementById('modal-bg').classList.add('open');
    }

    function openVendor(id) {
      const v = DATA.vendors.find(x => x.id === id);
      if (!v) return;
      const vArts = DATA.articles.filter(a => a.vendorId === id || a.vendorId === 'ALL');
      document.getElementById('modal-title').textContent = 'Cộng đồng ' + v.id + ' – ' + v.factoryName;
      document.getElementById('modal-body').innerHTML =
        '<div style="border-left:4px solid ' + esc(v.accentColor) + ';padding-left:12px;margin-bottom:14px;">' +
          '<h2 class="font-serif" style="margin:0;color:#0B192C;">' + esc(v.id) + '</h2>' +
          '<div style="font-size:12px;color:#B45309;font-weight:700;">' + esc(v.tagline) + '</div>' +
          '<p style="font-size:13px;color:#334155;margin:6px 0 0;">' + esc(v.intro) + '</p>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px;">' +
          '<div class="kpi-box"><div class="kpi-label">Địa điểm</div><div style="font-size:12px;font-weight:700;margin-top:2px;">' + esc(v.location) + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">Nhân sự thực tế</div><div class="kpi-val font-mono">' + v.manpowerActual + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">Số line / Giám đốc</div><div style="font-size:12px;font-weight:700;margin-top:2px;">' + v.linesCount + ' line &bull; ' + esc(v.director) + '</div></div>' +
        '</div>' +
        '<strong style="font-size:12px;color:#0B192C;">Thành tích nổi bật</strong>' +
        '<ul style="margin:6px 0 14px;padding-left:18px;font-size:13px;color:#334155;">' + v.achievements.map(ac => '<li>' + esc(ac) + '</li>').join('') + '</ul>' +
        '<strong style="font-size:12px;color:#0B192C;">Tin tức liên quan (' + vArts.length + ')</strong>' +
        '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:8px;">' +
          vArts.slice(0, 4).map(a => '<div onclick="openArticle(\\'' + esc(a.id) + '\\')" style="border:1px solid #D4CCB8;background:#FFFFFF;padding:8px;cursor:pointer;"><div style="font-weight:700;font-size:12px;">' + esc(a.title) + '</div><div style="font-size:10px;color:#64748B;margin-top:3px;">' + esc(a.publishedDate) + '</div></div>').join('') +
        '</div>';
      document.getElementById('modal-bg').classList.add('open');
    }

    function openEvent(id) {
      const ev = DATA.events.find(e => e.id === id);
      if (!ev) return;
      const reg = regEventIds.has(id);
      const cnt = (ev.registeredUserIds ? ev.registeredUserIds.length : 0) + (reg ? 1 : 0);
      const pct = Math.min(100, Math.round((cnt / Math.max(1, ev.participantLimit)) * 100));
      document.getElementById('modal-title').textContent = 'Sự kiện • ' + ev.category;
      document.getElementById('modal-body').innerHTML =
        '<img class="modal-cover" src="' + esc(ev.coverImage) + '" alt="' + esc(ev.title) + '" />' +
        '<h2 class="font-serif" style="margin:0 0 8px;color:#0B192C;">' + esc(ev.title) + '</h2>' +
        '<div style="font-size:12px;color:#334155;margin-bottom:10px;">' +
          '<strong>Thời gian:</strong> ' + esc(ev.date) + ' (' + esc(ev.timeRange) + ')<br/>' +
          '<strong>Địa điểm:</strong> ' + esc(ev.location) + '<br/>' +
          '<strong>Đơn vị tổ chức:</strong> ' + esc(ev.organizer) + '<br/>' +
          '<strong>Hạn đăng ký:</strong> ' + esc(ev.registrationDeadline) +
        '</div>' +
        '<p class="article-p">' + esc(ev.description) + '</p>' +
        '<div style="font-size:12px;display:flex;justify-content:space-between;"><span>Số lượng đăng ký</span><strong class="font-mono">' + cnt + '/' + ev.participantLimit + '</strong></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
        '<div style="margin-top:12px;"><button class="btn-reg ' + (reg ? 'done' : '') + '" style="padding:8px 18px;font-size:12px;" onclick="toggleReg(\\'' + esc(ev.id) + '\\');openEvent(\\'' + esc(ev.id) + '\\')">' + (reg ? 'Đã đăng ký tham gia &#10003;' : 'Đăng ký tham gia ngay') + '</button></div>';
      document.getElementById('modal-bg').classList.add('open');
    }

    function openLightbox(idx) {
      const g = DATA.gallery[idx];
      if (!g) return;
      const prev = (idx - 1 + DATA.gallery.length) % DATA.gallery.length;
      const next = (idx + 1) % DATA.gallery.length;
      document.getElementById('modal-title').textContent = g.albumName + ' (' + (idx + 1) + '/' + DATA.gallery.length + ')';
      document.getElementById('modal-body').innerHTML =
        '<img src="' + esc(g.imageUrl) + '" alt="' + esc(g.caption) + '" style="width:100%;max-height:62vh;object-fit:contain;background:#0B192C;border:1px solid #D4CCB8;" />' +
        '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
          '<div><strong style="font-size:13px;">' + esc(g.caption) + '</strong><div style="font-size:11px;color:#475569;">' + esc(g.vendorId === 'ALL' ? '7 Vendor' : g.vendorId) + ' &bull; ' + esc(g.uploadedBy) + ' &bull; ' + esc(g.uploadDate) + '</div></div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="vpill" onclick="openLightbox(' + prev + ')">&larr; Trước</button>' +
            '<button class="vpill" onclick="openLightbox(' + next + ')">Tiếp &rarr;</button>' +
          '</div>' +
        '</div>';
      document.getElementById('modal-bg').classList.add('open');
    }

    function openModal(type) {
      if (type === 'gallery') {
        const items = DATA.gallery.filter(g => galVendor === 'ALL' || g.vendorId === galVendor);
        document.getElementById('modal-title').textContent = 'Thư viện Ảnh NHỊP CẦU (' + items.length + ' ảnh)';
        document.getElementById('modal-body').innerHTML =
          '<div class="pill-row" style="padding:0 0 12px;">' +
            '<button class="vpill ' + (galVendor === 'ALL' ? 'active' : '') + '" onclick="galVendor=\\'ALL\\';openModal(\\'gallery\\')">Tất cả</button>' +
            DATA.vendors.map(v => '<button class="vpill ' + (galVendor === v.id ? 'active' : '') + '" onclick="galVendor=\\'' + esc(v.id) + '\\';openModal(\\'gallery\\')">' + esc(v.id) + '</button>').join('') +
          '</div>' +
          '<div class="gal-full-grid" style="padding:0;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));">' +
            items.map(g => {
              const realIdx = DATA.gallery.indexOf(g);
              return '<div class="gal-card" onclick="openLightbox(' + realIdx + ')"><img src="' + esc(g.imageUrl) + '" alt="' + esc(g.caption) + '" /><div class="gal-cap"><strong>' + esc(g.albumName) + '</strong><div style="color:#475569;margin-top:2px;">' + esc(g.caption) + '</div></div></div>';
            }).join('') +
          '</div>';
      } else if (type === 'recognition') {
        document.getElementById('modal-title').textContent = 'Bảng Vinh Danh Nhân Viên & Tập Thể';
        document.getElementById('modal-body').innerHTML =
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;">' +
            DATA.recognitions.map(r =>
              '<div style="border:1px solid #D4CCB8;background:#FFFFFF;padding:12px;display:flex;gap:10px;align-items:flex-start;">' +
                '<img src="' + esc(r.photoUrl) + '" alt="' + esc(r.honoreeName) + '" style="width:62px;height:62px;object-fit:cover;border:1px solid #D4CCB8;flex-shrink:0;" />' +
                '<div>' +
                  '<div style="font-size:10px;font-weight:800;color:#B45309;text-transform:uppercase;">' + esc(r.category) + ' &bull; ' + esc(r.period) + '</div>' +
                  '<div class="font-serif" style="font-size:15px;font-weight:700;color:#0B192C;">' + esc(r.honoreeName) + '</div>' +
                  '<div style="font-size:11px;color:#475569;">' + esc(r.roleOrDept) + ' (' + esc(r.vendorId) + ')</div>' +
                  '<div style="font-size:11px;color:#334155;margin-top:4px;">' + esc(r.achievement) + '</div>' +
                '</div>' +
              '</div>'
            ).join('') +
          '</div>';
      }
      document.getElementById('modal-bg').classList.add('open');
    }

    function closeModal() {
      document.getElementById('modal-bg').classList.remove('open');
    }

    renderKpis();
    renderCats();
    renderView();
  </script>
</body>
</html>`;
}

export async function downloadNhipCauStandaloneHtml(
  input: Omit<NhipCauExportInput, 'imageMap'>
): Promise<string> {
  const imageMap = await collectInlinedImageMap(input);
  const html = buildNhipCauStandaloneHtml({ ...input, imageMap });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `NHIP_CAU_OUTSOURCING_BaoCao_${stamp}.html`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
