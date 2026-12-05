#!/usr/bin/env node
// SHIP ANYTHING reference inspector: one polite, read-only visit to one public page.
// No npm dependencies of its own; drives Playwright found at runtime.
// Exit codes: 0 ok, 2 usage, 3 Playwright missing, 4 robots disallow, 5 blocked / navigation failure.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const TOOL = 'ship-anything-reference-inspector';
const TOOL_VERSION = '0.1.0';
const MAX_FULL_HEIGHT = 12000;
const WATCHDOG_MS = 240000;
const VIEWPORTS = {
  desktop: { width: 1440, height: 900, isMobile: false },
  tablet: { width: 820, height: 1180, isMobile: true },
  mobile: { width: 390, height: 844, isMobile: true },
};

class Exit extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const log = (...a) => console.error('[inspect]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout after ${ms}ms: ${label}`)), ms))]);

// ---------------------------------------------------------------- args
function parseArgs(argv) {
  const o = { viewports: ['desktop', 'tablet', 'mobile'], scrollSteps: 12, frames: 6, json: false, summary: false };
  const need = (i, n) => { if (i + 1 >= argv.length) throw new Exit(2, `missing value for ${n}`); return argv[i + 1]; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url') o.url = need(i++, a);
    else if (a === '--out') o.out = need(i++, a);
    else if (a === '--id') o.id = need(i++, a);
    else if (a === '--viewports') o.viewports = need(i++, a).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--scroll-steps') o.scrollSteps = Number(need(i++, a));
    else if (a === '--frames') o.frames = Number(need(i++, a));
    else if (a === '--json') o.json = true;
    else if (a === '--summary') o.summary = true;
    else if (a === '-h' || a === '--help') { o.help = true; }
    else throw new Exit(2, `unknown argument: ${a}`);
  }
  return o;
}
const USAGE = `Usage: node inspect-site.mjs --url <https://...> [--out <dir>] [--id <ref-id>] [--viewports desktop,tablet,mobile]
                          [--scroll-steps 12] [--frames 6] [--json] [--summary]
One page, one navigation per viewport, robots.txt enforced (no override), no clicks/logins/forms.
Exit: 0 ok, 2 usage, 3 Playwright missing, 4 robots disallow, 5 blocked or navigation failure.`;

// ---------------------------------------------------------------- playwright discovery
async function loadPlaywright() {
  const tried = [];
  const attempts = [];
  if (process.env.PLAYWRIGHT_MODULE_PATH) attempts.push({ spec: process.env.PLAYWRIGHT_MODULE_PATH, from: path.join(process.cwd(), '_.js'), label: 'PLAYWRIGHT_MODULE_PATH' });
  for (const base of [path.join(process.cwd(), '_.js'), new URL(import.meta.url).pathname])
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) attempts.push({ spec: name, from: base, label: `${name} from ${path.dirname(base)}` });
  for (const t of attempts) {
    try {
      const resolved = createRequire(t.from).resolve(t.spec);
      const mod = await import(pathToFileURL(resolved).href);
      const chromium = mod.chromium ?? mod.default?.chromium;
      if (!chromium) { tried.push(`${t.label}: no chromium export`); continue; }
      return { chromium, version: findPkgVersion(resolved), resolved };
    } catch (e) { tried.push(`${t.label}: ${String(e.code || e.message).slice(0, 60)}`); }
  }
  throw new Exit(3, `Playwright not found. Fix, in a scratch directory (not your project):\n  npm i -D playwright && npx playwright install chromium\nthen run from there, or set PLAYWRIGHT_MODULE_PATH=<dir>/node_modules/playwright\nTried: ${tried.join('; ')}`);
}
function findPkgVersion(file) {
  let d = path.dirname(file);
  for (let i = 0; i < 6; i++) {
    try { const p = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')); if (p.name && p.version && /playwright/.test(p.name)) return `${p.name}@${p.version}`; } catch {}
    d = path.dirname(d);
  }
  return 'unknown';
}

// ---------------------------------------------------------------- robots.txt
function parseRobots(text) {
  const groups = []; let cur = null; let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim(); if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastWasAgent = true; }
    else if (k === 'allow' || k === 'disallow') { if (cur) cur.rules.push({ type: k, pattern: v }); lastWasAgent = false; }
    else lastWasAgent = false;
  }
  return groups;
}
function ruleMatches(pattern, target) {
  if (pattern === '') return false;
  const anchored = pattern.endsWith('$'); const p = anchored ? pattern.slice(0, -1) : pattern;
  const re = new RegExp('^' + p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
  return re.test(target);
}
function robotsDecision(groups, target) {
  const mine = groups.filter((g) => g.agents.some((a) => a && a !== '*' && TOOL.includes(a) || a === TOOL));
  const star = groups.filter((g) => g.agents.includes('*'));
  const use = mine.length ? mine : star;
  if (!use.length) return { allowed: true, rule: null, group: 'none' };
  let best = null;
  for (const g of use) for (const r of g.rules) {
    if (!ruleMatches(r.pattern, target)) continue;
    const len = r.pattern.length;
    if (!best || len > best.len || (len === best.len && r.type === 'allow')) best = { len, type: r.type, pattern: r.pattern };
  }
  const group = mine.length ? TOOL : '*';
  if (!best) return { allowed: true, rule: null, group };
  return { allowed: best.type === 'allow', rule: `${best.type}: ${best.pattern}`, group };
}
async function checkRobots(urlStr) {
  const u = new URL(urlStr);
  const robotsUrl = `${u.origin}/robots.txt`;
  const target = u.pathname + u.search;
  const base = { robotsUrl, checked: true, target };
  let res;
  try {
    res = await fetch(robotsUrl, { headers: { 'user-agent': `${TOOL}/${TOOL_VERSION}` }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
  } catch (e) {
    throw new Exit(5, `cannot reach ${u.host} (robots.txt fetch failed: ${e.cause?.code || e.message}). Nothing was loaded.`);
  }
  if (res.status >= 500) return { ...base, status: res.status, allowed: false, rule: `robots.txt unavailable (HTTP ${res.status}); treated as disallow per RFC 9309` };
  if (res.status >= 400) return { ...base, status: res.status, allowed: true, rule: 'no robots.txt (4xx): allowed per RFC 9309' };
  const ct = res.headers.get('content-type') || '';
  const text = (await res.text()).slice(0, 500000);
  if (/text\/html/i.test(ct) && /<html/i.test(text.slice(0, 2000))) return { ...base, status: res.status, allowed: true, rule: 'robots.txt URL returned HTML (treated as absent)' };
  const d = robotsDecision(parseRobots(text), target);
  return { ...base, status: res.status, ...d };
}

// ---------------------------------------------------------------- in-page collectors (serialised: self-contained)
function collectDom() {
  const out = {};
  out.metaDescription = (document.querySelector('meta[name=description]')?.content || document.querySelector('meta[property="og:description"]')?.content || '').slice(0, 300) || null;
  const vw = window.innerWidth;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'HEAD', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'BR', 'PATH', 'DEFS', 'G']);
  const cs = (el) => getComputedStyle(el);
  const visible = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = cs(el); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const cache = new Map(); let ctx2d = null;
  const toHex = (str) => {
    if (!str) return null; if (cache.has(str)) return cache.get(str);
    let res = null;
    const m = str.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)$/);
    const hx = (n) => Math.round(n).toString(16).padStart(2, '0');
    if (m) {
      let a = m[4] === undefined ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      res = a < 0.02 ? null : '#' + hx(m[1]) + hx(m[2]) + hx(m[3]) + (a < 1 ? hx(a * 255) : '');
    } else if (str !== 'transparent' && CSS.supports('color', str)) {
      try {
        if (!ctx2d) { const c = document.createElement('canvas'); c.width = c.height = 1; ctx2d = c.getContext('2d', { willReadFrequently: true }); }
        ctx2d.clearRect(0, 0, 1, 1); ctx2d.fillStyle = '#000'; ctx2d.fillStyle = str; ctx2d.fillRect(0, 0, 1, 1);
        const d = ctx2d.getImageData(0, 0, 1, 1).data;
        res = d[3] < 5 ? null : '#' + hx(d[0]) + hx(d[1]) + hx(d[2]) + (d[3] < 255 ? hx(d[3]) : '');
      } catch { res = null; }
    }
    cache.set(str, res); return res;
  };
  const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  const inc = (map, k) => map.set(k, (map.get(k) || 0) + 1);
  const all = [document.documentElement, document.body, ...document.body.querySelectorAll('*')].filter((el) => !SKIP.has(el.tagName.toUpperCase()) && !(el instanceof SVGElement && el.tagName.toLowerCase() !== 'svg')).slice(0, 5000);
  const vis = all.filter(visible);

  // ----- typography samples
  const effBg = (el) => { for (let e = el; e; e = e.parentElement) { const h = toHex(cs(e).backgroundColor); if (h) return h; } return toHex(cs(document.documentElement).backgroundColor) || '#ffffff (browser default)'; };
  const sample = (el) => { if (!el) return null; const s = cs(el); return { fontFamily: s.fontFamily.slice(0, 120), fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, color: toHex(s.color), background: toHex(s.backgroundColor) || 'transparent', effectiveBackground: effBg(el) }; };
  const firstVis = (sel) => [...document.querySelectorAll(sel)].find(visible) || document.querySelector(sel);
  out.typography = { body: sample(document.body), h1: sample(firstVis('h1')), h2: sample(firstVis('h2')), p: sample(firstVis('main p, p')), a: sample(firstVis('main a, a')), button: sample(firstVis('button, [role=button]')), nav: sample(firstVis('nav')) };
  const fam = new Map();
  vis.forEach((el) => { if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) inc(fam, cs(el).fontFamily.split(',')[0].replace(/["']/g, '').trim()); });
  out.fontFamiliesInUse = top(fam, 6).map(([family, count]) => ({ family, count }));

  // ----- palette, radius, shadow, spacing
  const tc = new Map(), bc = new Map(), oc = new Map(), rad = new Map(), sh = new Map(), sp = new Map();
  vis.forEach((el) => {
    const s = cs(el);
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { const h = toHex(s.color); if (h) inc(tc, h); }
    const b = toHex(s.backgroundColor); if (b) inc(bc, b);
    if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') { const h = toHex(s.borderTopColor); if (h) inc(oc, h); }
    let r = s.borderTopLeftRadius; if (r && r !== '0px') { if (parseFloat(r) > 1000) r = '9999px (pill)'; inc(rad, r); }
    if (s.boxShadow && s.boxShadow !== 'none') inc(sh, s.boxShadow.slice(0, 140));
    for (const p of ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'rowGap', 'columnGap']) {
      const v = s[p]; if (v && /^\d+(\.\d+)?px$/.test(v) && v !== '0px') inc(sp, v);
    }
  });
  const fmt = (m, n) => top(m, n).map(([value, count]) => ({ value, count }));
  out.palette = { text: fmt(tc, 12), background: fmt(bc, 12), border: fmt(oc, 12), note: 'counts of computed colours on visible elements (first 5000 DOM nodes); #rrggbbaa where alpha<1; wide-gamut colours clamped to sRGB' };
  out.borderRadius = fmt(rad, 10);
  out.boxShadows = fmt(sh, 8);
  out.spacing = fmt(sp, 12);
  let container = null;
  vis.forEach((el) => {
    const r = el.getBoundingClientRect(); const s = cs(el);
    if (r.width >= 480 && r.width < vw - 1 && Math.abs(r.left - (document.documentElement.clientWidth - r.right)) <= 2 && !['fixed', 'absolute'].includes(s.position) && r.height > 60) {
      if (!container || r.width > container.width) container = { width: Math.round(r.width), tag: el.tagName.toLowerCase(), cls: (el.getAttribute('class') || '').slice(0, 60), maxWidth: s.maxWidth };
    }
  });
  out.container = container;

  // ----- fonts, css variables
  const fonts = []; try { document.fonts.forEach((f) => fonts.push({ family: f.family.replace(/["']/g, ''), weight: f.weight, style: f.style, status: f.status })); } catch {}
  out.fontsLoaded = fonts.slice(0, 40);
  const vars = new Map(); let sheets = 0, blocked = 0, rm = false; const rmSheets = [];
  const walk = (rules, href) => { for (const r of rules) {
    if (r.cssRules && r.media && /prefers-reduced-motion/.test(r.conditionText || r.media.mediaText)) { rm = true; if (href && rmSheets.length < 3) rmSheets.push(href.slice(0, 80)); }
    if (r.style && r.selectorText && /(^|[\s,])(:root|html)\b/.test(r.selectorText)) for (const n of r.style) if (n.startsWith('--')) vars.set(n, 1);
    if (r.cssRules) walk(r.cssRules, href); } };
  for (const sheet of document.styleSheets) { try { const rules = sheet.cssRules; sheets++; walk(rules, sheet.href || 'inline'); } catch { blocked++; } }
  const rootCs = cs(document.documentElement);
  out.cssVariables = [...vars.keys()].slice(0, 60).map((n) => ({ name: n, value: rootCs.getPropertyValue(n).trim().slice(0, 80) }));
  out.cssVariablesTotal = vars.size;

  // ----- structure
  const txt = (el, n = 80) => (el.getAttribute('aria-label') || (el.innerText || el.textContent || '').split('\n').map((x) => x.trim()).find(Boolean) || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const q = (s) => [...document.querySelectorAll(s)];
  out.structure = {
    landmarks: { header: q('header, [role=banner]').length, nav: q('nav, [role=navigation]').length, main: q('main, [role=main]').length, footer: q('footer, [role=contentinfo]').length },
    headings: q('h1, h2, h3').filter(visible).slice(0, 60).map((h) => ({ level: h.tagName.toLowerCase(), text: txt(h) })),
    navLinks: [...new Set(q('nav a, header a').filter(visible).map((a) => txt(a, 40)).filter(Boolean))].slice(0, 40),
    ctaLabels: (() => { const m = new Map(); const hrefs = new Map(); q('button, [role=button], a[class*=btn], a[class*=button], a[class*=cta], a[class*=Button]').filter(visible).forEach((b) => { const t = txt(b, 40); if (t) { inc(m, t); if (b.tagName === 'A' && b.href && !hrefs.has(t)) hrefs.set(t, b.href); } }); return top(m, 15).map(([label, count]) => ({ label, count, ...(hrefs.has(label) ? { href: hrefs.get(label) } : {}) })); })(),
    forms: q('form').map((f) => { const fields = [...f.querySelectorAll('input, select, textarea')].filter((i) => i.type !== 'hidden'); return { fields: fields.length, types: [...new Set(fields.map((i) => i.tagName === 'INPUT' ? i.type : i.tagName.toLowerCase()))] }; }).slice(0, 10),
    tables: q('table').length,
    images: (() => { const im = q('img'); return { total: im.length, lazy: im.filter((i) => i.loading === 'lazy').length, srcset: im.filter((i) => i.srcset).length, picture: q('picture').length, svg: q('svg').length, missingAlt: im.filter((i) => !i.hasAttribute('alt')).length }; })(),
    videos: q('video').map((v) => ({ autoplay: v.autoplay, loop: v.loop, muted: v.muted, playsInline: v.playsInline })).slice(0, 10),
    canvases: q('canvas').length,
    iframes: q('iframe').map((f) => { try { return new URL(f.src, location.href).host; } catch { return 'about:blank'; } }).slice(0, 10),
  };

  // ----- technology evidence (verified = hard signals only)
  const tech = [];
  const add = (name, evidence, confidence) => tech.push({ name, evidence, confidence });
  const w = window;
  if (w.gsap) add('GSAP', `window.gsap${w.gsap.version ? ' version ' + w.gsap.version : ''}`, 'verified');
  if (w.ScrollTrigger) add('GSAP ScrollTrigger', 'window.ScrollTrigger present', 'verified');
  if (w.ScrollSmoother) add('GSAP ScrollSmoother', 'window.ScrollSmoother present', 'verified');
  if (w.THREE) add('three.js', `window.THREE${w.THREE.REVISION ? ' r' + w.THREE.REVISION : ''}`, 'verified');
  if (w.__NEXT_DATA__ || w.next?.version) add('Next.js', w.__NEXT_DATA__ ? 'window.__NEXT_DATA__ present' : `window.next.version ${w.next.version}`, 'verified');
  if (w.__NUXT__ || w.$nuxt) add('Nuxt', 'window.__NUXT__ / $nuxt present', 'verified');
  if (w.Shopify) add('Shopify', `window.Shopify${w.Shopify.theme?.name ? ' theme ' + String(w.Shopify.theme.name).slice(0, 40) : ''}`, 'verified');
  if (w.Webflow) add('Webflow', 'window.Webflow present', 'verified');
  if (document.documentElement.hasAttribute('data-wf-site')) add('Webflow', 'html[data-wf-site] attribute', 'verified');
  if (w.jQuery) add('jQuery', `window.jQuery ${w.jQuery.fn?.jquery || ''}`.trim(), 'verified');
  if (w.Lenis || document.documentElement.classList.contains('lenis')) add('Lenis smooth scroll', w.Lenis ? 'window.Lenis present' : 'html.lenis class', 'verified');
  if (w.LocomotiveScroll || document.documentElement.classList.contains('has-scroll-smooth')) add('Locomotive Scroll', 'window.LocomotiveScroll or html.has-scroll-smooth', 'verified');
  if (w.Vue || document.querySelector('[data-v-app]') || q('*').slice(0, 800).some((e) => e.__vue_app__)) add('Vue', 'window.Vue, [data-v-app] or __vue_app__ on a DOM node', 'verified');
  if (w.Alpine) add('Alpine.js', 'window.Alpine present', 'verified');
  const hook = w.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (hook?.renderers?.size) add('React', `React DevTools hook reports ${hook.renderers.size} renderer(s)`, 'verified');
  else { const roots = [document.getElementById('root'), document.getElementById('__next'), document.body, ...[...document.body.children].slice(0, 6)].filter(Boolean); const k = roots.flatMap((r) => Object.keys(r)).find((x) => x.startsWith('__reactContainer$') || x.startsWith('__reactFiber$')); if (k) add('React', `DOM node has ${k.split('$')[0]}$ property`, 'verified'); }
  const gen = document.querySelector('meta[name=generator]'); if (gen) add('Generator: ' + gen.content.slice(0, 40), 'meta[name=generator]', 'verified');
  const scripts = [...new Set([...document.scripts].map((s) => s.src).concat(q('link[rel=modulepreload], link[rel=preload][as=script]').map((l) => l.href)).filter(Boolean))];
  const URLS = [[/gsap(\.min)?\.js|\/gsap@|gsap\/dist|TweenMax/i, 'GSAP'], [/ScrollTrigger/i, 'GSAP ScrollTrigger'], [/(^|\/)three(\.module)?(\.min)?\.js|\/three@|three\/build/i, 'three.js'], [/lenis/i, 'Lenis smooth scroll'], [/locomotive-scroll/i, 'Locomotive Scroll'], [/jquery[-.@\d]/i, 'jQuery'], [/swiper/i, 'Swiper'], [/lottie/i, 'Lottie'], [/\/_next\/static\//, 'Next.js'], [/\/_nuxt\//, 'Nuxt'], [/\/_astro\//, 'Astro'], [/cdn\.shopify\.com/, 'Shopify'], [/website-files\.com|webflow\.com/, 'Webflow'], [/framerusercontent\.com/, 'Framer'], [/\/wp-content\/|\/wp-includes\//, 'WordPress'], [/react(-dom)?(\.production)?(\.min)?\.js/i, 'React'], [/vue(\.runtime)?(\.global)?(\.prod)?(\.min)?\.js/i, 'Vue'], [/framer-motion|motion\.dev/i, 'Motion (framer-motion)'], [/pixi(\.min)?\.js/i, 'PixiJS'], [/barba/i, 'Barba.js']];
  URLS.forEach(([re, name]) => { const hit = scripts.find((s) => re.test(s)); if (hit) { let e = hit; try { const u = new URL(hit); e = u.host + u.pathname.slice(0, 60); } catch {} add(name, `script URL names it: ${e}`, 'verified'); } });
  // inferred, pattern-based only
  const TW = /^(?:(?:sm|md|lg|xl|2xl|hover|focus|dark|group-hover):)?(?:flex|grid|block|hidden|items-\w+|justify-\w+|gap-\d+|p[xytblr]?-\d+|m[xytblr]?-(?:\d+|auto)|text-(?:xs|sm|base|lg|\d?xl)|font-(?:medium|semibold|bold)|rounded(?:-\w+)?|w-\w+|h-\w+|border(?:-\w+)?|bg-\S+)$/;
  const twEls = q('[class]').filter((e) => typeof e.className === 'string' && e.className.split(/\s+/).filter((c) => TW.test(c)).length >= 3).length;
  if (twEls >= 30) add('Tailwind-style utility classes', `${twEls} elements carry >=3 utility-pattern classes (pattern match only; could be a Tailwind-compatible system)`, 'inferred');
  if (q('.container .row [class*="col-"]').length > 3) add('Bootstrap-style grid', '.container > .row > .col-* class pattern', 'inferred');
  if (q('[class*="svelte-"]').length > 5) add('Svelte', 'svelte-<hash> class pattern', 'inferred');
  if (q('canvas').length && !tech.some((t) => t.name === 'three.js')) add('Canvas element (possibly WebGL/2D)', `${q('canvas').length} <canvas> present; renderer library not identified`, 'inferred');
  const seen = new Map(); tech.forEach((t) => { const p = seen.get(t.name); if (!p) seen.set(t.name, { ...t }); else { if (t.confidence === 'verified' && p.confidence !== 'verified') { p.confidence = 'verified'; } if (!p.evidence.includes(t.evidence)) p.evidence += '; ' + t.evidence; } });
  out.technology = [...seen.values()];

  // ----- static motion facts
  const tdur = new Map(), tease = new Map(), anim = new Map();
  const splitTop = (s) => { const r = []; let d = 0, c = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { r.push(c.trim()); c = ''; } else c += ch; } r.push(c.trim()); return r; };
  vis.forEach((el) => {
    const s = cs(el);
    if (s.transitionProperty !== 'none' && s.transitionDuration !== '0s') {
      const durs = splitTop(s.transitionDuration), eases = splitTop(s.transitionTimingFunction);
      durs.forEach((d, i) => { if (d !== '0s') { inc(tdur, d); inc(tease, eases[i % eases.length]); } });
    }
    if (s.animationName && s.animationName !== 'none') splitTop(s.animationName).forEach((n) => inc(anim, n));
  });
  const fixedSticky = [];
  vis.forEach((el) => { const p = cs(el).position; if ((p === 'fixed' || p === 'sticky') && fixedSticky.length < 10) fixedSticky.push({ position: p, el: el.tagName.toLowerCase() + ((el.getAttribute('class') || '').trim() ? '.' + el.getAttribute('class').trim().split(/\s+/)[0].slice(0, 30) : ''), text: txt(el, 30) }); });
  const snap = all.filter((el) => { const t = cs(el).scrollSnapType; return t && t !== 'none'; }).length;
  const sb = new Set(); [document.documentElement, document.body].forEach((e) => sb.add(cs(e).scrollBehavior));
  const smoothLib = tech.filter((t) => /Lenis|Locomotive|ScrollSmoother/.test(t.name)).map((t) => t.name);
  out.motionStatic = {
    reducedMotionRules: { present: rm, readableSheets: sheets, unreadableSheets: blocked, inSheets: rmSheets, note: rm ? 'prefers-reduced-motion media rule found in a readable stylesheet' : 'not found in readable stylesheets' + (blocked ? `; ${blocked} cross-origin sheet(s) could not be read` : '') },
    transitionDurations: fmt(tdur, 8), transitionEasings: fmt(tease, 8), animationNames: fmt(anim, 12),
    fixedOrSticky: fixedSticky, scrollSnapElements: snap, scrollBehavior: [...sb], smoothScrollLibrary: smoothLib,
  };

  // ----- responsive bits for this viewport
  const navVis = q('nav a, header a').filter(visible);
  const burger = q('button, [role=button]').filter(visible).filter((b) => b.hasAttribute('aria-expanded') || /menu|navigation|nav/i.test(b.getAttribute('aria-label') || '') || /^menu$/i.test(txt(b)) || /burger|menu-?toggle|nav-?toggle/i.test(b.getAttribute('class') || ''));
  out.responsive = { viewportWidth: vw, horizontalOverflow: document.documentElement.scrollWidth > vw + 1, scrollWidth: document.documentElement.scrollWidth, visibleNavLinks: navVis.length, menuButton: burger.length > 0, menuButtonEvidence: burger.slice(0, 2).map((b) => txt(b, 30) || b.tagName.toLowerCase()), h1FontSize: out.typography.h1?.fontSize || null, containerWidth: container?.width ?? null, documentHeight: document.documentElement.scrollHeight };

  // ----- stash hover candidates (for later) & finish
  window.__siHover = q('nav a, header a, nav button, header button').filter((e) => { const r = e.getBoundingClientRect(); return visible(e) && r.top >= 0 && r.bottom <= window.innerHeight; }).filter((e, i, a) => a.findIndex((x) => txt(x, 40) === txt(e, 40)) === i).slice(0, 12);
  out.hoverCandidates = window.__siHover.length;
  return out;
}

function setupTracking() {
  const SK = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'HEAD', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'BR']);
  const ok = (el) => { if (SK.has(el.tagName) || (el instanceof SVGElement && el.tagName.toLowerCase() !== 'svg')) return false; const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width >= 40 && r.height >= 16 && r.width * r.height >= 1500; };
  const pri = [...document.body.querySelectorAll('*')].filter((e) => { if (!ok(e)) return false; const s = getComputedStyle(e); return s.opacity !== '1' || s.transform !== 'none' || /reveal|fade|animate|aos|scroll|parallax/i.test(e.getAttribute('class') || '') || e.hasAttribute('data-aos') || [...e.attributes].some((a) => /^data-(scroll|gsap|motion|sal|reveal)/.test(a.name)); });
  const gen = [...document.body.querySelectorAll('h1,h2,h3,img,picture,video,canvas,figure,section,article,li,button,p')].filter(ok);
  const picked = []; const seen = new Set();
  const take = (arr, n) => { const step = Math.max(1, arr.length / n); for (let i = 0; i < arr.length && picked.length < 40 && n > 0; i += step) { const e = arr[Math.floor(i)]; if (!seen.has(e)) { seen.add(e); picked.push(e); n--; } } };
  take(pri, 18); take(gen, 40 - picked.length);
  window.__siTracked = picked;
  const label = (e) => e.tagName.toLowerCase() + ((e.getAttribute('class') || '').trim() ? '.' + e.getAttribute('class').trim().split(/\s+/)[0].slice(0, 30) : '') + ((e.textContent || '').trim() ? ` "${e.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)}"` : '');
  return picked.map(label);
}
function sampleTracking() {
  return { y: Math.round(window.scrollY), animations: document.getAnimations().length, running: document.getAnimations().filter((a) => a.playState === 'running').length, els: (window.__siTracked || []).map((e) => { const s = getComputedStyle(e); return [s.transform, s.opacity]; }), maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight) };
}
function hoverSnapshot(i) {
  const e = (window.__siHover || [])[i]; if (!e) return null; const s = getComputedStyle(e);
  return { label: (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30), sig: [s.color, s.backgroundColor, s.transform, s.boxShadow, s.opacity, s.textDecorationLine, s.borderTopColor].join('|'), cx: Math.round(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2), cy: Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2) };
}
function perfSnapshot() {
  const p = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint');
  return { fcp: p ? Math.round(p.startTime) : null, lcp: window.__si?.lcp ?? null, lcpElement: window.__si?.lcpEl ?? null, cls: window.__si ? Math.round(window.__si.cls * 1000) / 1000 : null };
}
function initObservers() {
  window.__si = { lcp: null, lcpEl: null, cls: 0 };
  try { new PerformanceObserver((l) => { const e = l.getEntries().pop(); window.__si.lcp = Math.round(e.startTime); window.__si.lcpEl = e.element ? e.element.tagName.toLowerCase() : null; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__si.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
}
function blockProbe() {
  const body = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
  return { title: document.title, text: body.slice(0, 600), textLen: body.length, markers: { cfChallenge: !!document.querySelector('#challenge-form, #cf-challenge-running, .cf-browser-verification, [id^=cf-chl], #challenge-running, #challenge-stage'), captchaFrame: !!document.querySelector('iframe[src*="captcha" i], iframe[src*="turnstile" i], iframe[src*="hcaptcha" i], .g-recaptcha, .h-captcha, .cf-turnstile') } };
}
const CHALLENGE_RE = /just a moment|attention required|verify (that )?you are (a )?human|are you (a )?(human|robot)|captcha|checking (your|if the site connection)|access denied|unusual traffic|security check|ddos protection|request blocked|pardon our interruption|px-captcha|enable javascript and cookies to continue/i;

// ---------------------------------------------------------------- per-viewport run
async function inspectViewport(browser, name, opts, ctxInfo, isPrimary, outDir) {
  const vp = VIEWPORTS[name];
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.isMobile, deviceScaleFactor: 1, reducedMotion: 'no-preference', locale: 'en-US', serviceWorkers: 'block', userAgent: ctxInfo.ua });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const consoleErrors = [], failed = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrors.push(('pageerror: ' + e.message).slice(0, 200)));
  page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText || 'failed'} ${r.url().slice(0, 120)}`));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  const reqs = new Map(); let total = 0, js = 0, count = 0;
  cdp.on('Network.responseReceived', (e) => reqs.set(e.requestId, e.type));
  cdp.on('Network.loadingFinished', (e) => { count++; total += e.encodedDataLength || 0; if (reqs.get(e.requestId) === 'Script') js += e.encodedDataLength || 0; });
  await page.addInitScript(initObservers);

  let resp;
  log(`${name}: navigating`);
  try { resp = await page.goto(opts.url, { waitUntil: 'load', timeout: 30000 }); }
  catch (e) { await context.close(); throw new Exit(5, `navigation failed (${name}): ${e.message.split('\n')[0]}`); }
  try { await page.waitForLoadState('networkidle', { timeout: 6000 }); } catch {}
  await sleep(1200);
  const status = resp ? resp.status() : null;
  const headers = resp ? await resp.allHeaders() : {};
  const probe = await withTimeout(page.evaluate(blockProbe), 10000, 'blockProbe');
  const challenged = CHALLENGE_RE.test(probe.title) || probe.markers.cfChallenge || (probe.markers.captchaFrame && probe.textLen < 800) || ([403, 429, 503].includes(status) && (CHALLENGE_RE.test(probe.text) || probe.textLen < 300)) || status === 429;
  const res = { viewport: name, size: `${vp.width}x${vp.height}`, status, finalUrl: page.url(), title: probe.title };
  if (challenged) { await context.close(); return { ...res, blocked: true, blockEvidence: `status ${status}; title "${probe.title.slice(0, 60)}"; markers ${JSON.stringify(probe.markers)}` }; }
  if (status && status >= 400) { await context.close(); return { ...res, blocked: false, httpError: status }; }

  const perf = await withTimeout(page.evaluate(perfSnapshot), 10000, 'perf');
  const reqLoad = count, bytesLoad = total;
  await page.screenshot({ path: path.join(outDir, `${name}-fold.png`) });
  const dom = await withTimeout(page.evaluate(collectDom), 30000, 'collectDom');

  // hover (primary viewport only): up to 12 nav links/buttons, no clicks
  let hover = null;
  if (isPrimary && dom.hoverCandidates) {
    hover = [];
    for (let i = 0; i < Math.min(12, dom.hoverCandidates); i++) {
      try {
        const before = await withTimeout(page.evaluate(hoverSnapshot, i), 5000, 'hover-before'); if (!before) continue;
        await page.mouse.move(before.cx, before.cy); await sleep(350);
        const after = await withTimeout(page.evaluate(hoverSnapshot, i), 5000, 'hover-after');
        hover.push({ label: before.label, changed: !!after && after.sig !== before.sig });
      } catch { /* ignore a single hover failure */ }
    }
    await page.mouse.move(2, vp.height - 2);
  }

  // scroll sampling (primary viewport only)
  let scroll = null; let frames = [];
  if (isPrimary) {
    const labels = await withTimeout(page.evaluate(setupTracking), 15000, 'setupTracking');
    const base1 = await page.evaluate(sampleTracking); await sleep(500); const base2 = await page.evaluate(sampleTracking);
    const ambient = new Set(); base1.els.forEach((v, i) => { if (v[0] !== base2.els[i][0] || v[1] !== base2.els[i][1]) ambient.add(i); });
    const maxScroll = Math.min(base2.maxScroll, 25000);
    const steps = Math.max(1, opts.scrollSteps); const samples = [];
    for (let s = 0; s <= steps; s++) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round((maxScroll * s) / steps));
      await sleep(300);
      samples.push(await withTimeout(page.evaluate(sampleTracking), 10000, 'sample'));
    }
    const changed = [];
    labels.forEach((label, i) => {
      if (ambient.has(i)) return;
      const tr = new Set(samples.map((x) => x.els[i]?.[0])), op = new Set(samples.map((x) => x.els[i]?.[1]));
      const how = []; if (tr.size > 1) how.push(`transform (${tr.size} values)`); if (op.size > 1) how.push(`opacity (${op.size} values: ${[...op].slice(0, 4).join(', ')})`);
      if (how.length) changed.push({ element: label, changes: how, pattern: Math.max(tr.size, op.size) >= 4 ? 'continuous (scroll-linked likely)' : 'discrete (scroll-triggered likely)' });
    });
    scroll = { label: 'observed (sampled)', steps, scrollRange: maxScroll, tracked: labels.length, ambientTimeBased: [...ambient].map((i) => labels[i]).slice(0, 8), animationCountPerStep: samples.map((x) => ({ y: x.y, total: x.animations, running: x.running })), changedElements: changed.slice(0, 25), changedCount: changed.length, note: 'Sampled at discrete scroll positions with a 300 ms settle; sub-step motion, easing and GPU-driven effects are not captured.' };
    // frames
    const n = Math.max(0, opts.frames);
    for (let f = 0; f < n; f++) {
      const y = n === 1 ? 0 : Math.round((maxScroll * f) / (n - 1));
      await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y); await sleep(600);
      const file = `${name}-frame-${String(f + 1).padStart(2, '0')}.png`;
      await page.screenshot({ path: path.join(outDir, file) }); frames.push({ file, scrollY: y });
    }
  } else {
    // still scroll once so lazy content loads before the full-page capture
    const h = dom.responsive.documentHeight;
    for (let y = 0; y < Math.min(h, 15000); y += vp.height) { await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y); await sleep(200); }
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(500);
  const docH = await page.evaluate(() => document.documentElement.scrollHeight);
  const clipH = Math.min(docH, MAX_FULL_HEIGHT);
  try { await withTimeout(page.screenshot({ path: path.join(outDir, `${name}-full.png`), fullPage: true, clip: { x: 0, y: 0, width: vp.width, height: clipH } }), 30000, 'full screenshot'); } catch (e) { log(`${name}: full-page screenshot failed: ${e.message}`); }
  await context.close();
  return { ...res, blocked: false, headers: pickHeaders(headers), dom, hover, scroll, frames, fullPage: { documentHeight: docH, capturedHeight: clipH, capped: docH > MAX_FULL_HEIGHT },
    performance: { fcpMs: perf.fcp, lcpMs: perf.lcp, lcpElement: perf.lcpElement, cls: perf.cls, requests: reqLoad, transferBytes: bytesLoad, jsBytes: js, requestsAfterScroll: count, note: 'single unthrottled lab run at load; not comparable to field data' },
    quality: { consoleErrorCount: consoleErrors.length, consoleErrors: consoleErrors.slice(0, 5), failedRequestCount: failed.length, failedRequests: failed.slice(0, 5) } };
}
function pickHeaders(h) { const o = {}; for (const k of ['server', 'x-powered-by', 'x-vercel-id', 'cf-ray', 'x-shopify-stage', 'x-served-by', 'via', 'x-generator', 'content-security-policy']) if (h[k]) o[k] = k === 'content-security-policy' ? 'present' : String(h[k]).slice(0, 80); return o; }

// ---------------------------------------------------------------- aggregate
function aggregate(meta, vps) {
  const primary = vps.find((v) => v.dom);
  const d = primary.dom;
  const techHeader = [];
  const h = primary.headers || {};
  if (h['x-vercel-id']) techHeader.push({ name: 'Vercel hosting', evidence: 'x-vercel-id response header', confidence: 'verified' });
  if (h['cf-ray']) techHeader.push({ name: 'Cloudflare CDN', evidence: 'cf-ray response header', confidence: 'verified' });
  if (h['x-powered-by']) techHeader.push({ name: `x-powered-by: ${h['x-powered-by']}`, evidence: 'x-powered-by response header', confidence: 'verified' });
  const tech = [...d.technology, ...techHeader];
  const responsive = vps.filter((v) => v.dom).map((v) => ({ viewport: v.viewport, ...v.dom.responsive }));
  const changes = [];
  const a = responsive[0];
  for (const b of responsive.slice(1)) {
    if (a.visibleNavLinks !== b.visibleNavLinks) changes.push(`${a.viewport} -> ${b.viewport}: visible nav links ${a.visibleNavLinks} -> ${b.visibleNavLinks}`);
    if (a.menuButton !== b.menuButton) changes.push(`${a.viewport} -> ${b.viewport}: menu button ${a.menuButton ? 'present' : 'absent'} -> ${b.menuButton ? 'present' : 'absent'}`);
    if (a.h1FontSize !== b.h1FontSize) changes.push(`${a.viewport} -> ${b.viewport}: h1 font-size ${a.h1FontSize} -> ${b.h1FontSize}`);
    if (a.containerWidth !== b.containerWidth) changes.push(`${a.viewport} -> ${b.viewport}: container width ${a.containerWidth ?? 'full-bleed'} -> ${b.containerWidth ?? 'full-bleed'}`);
    if (b.horizontalOverflow) changes.push(`${b.viewport}: horizontal overflow detected (scrollWidth ${b.scrollWidth} > ${b.viewportWidth})`);
  }
  const qual = vps.filter((v) => v.quality);
  return {
    meta,
    visual: Object.fromEntries(vps.filter((v) => v.dom).map((v) => [v.viewport, { typography: v.dom.typography, fontFamiliesInUse: v.dom.fontFamiliesInUse, palette: v.dom.palette, borderRadius: v.dom.borderRadius, boxShadows: v.dom.boxShadows, spacing: v.dom.spacing, container: v.dom.container, fontsLoaded: v.dom.fontsLoaded, cssVariables: v.dom.cssVariables, cssVariablesTotal: v.dom.cssVariablesTotal }])),
    structure: d.structure,
    technology: { items: tech, note: 'verified = hard runtime/DOM/URL/header signal; inferred = pattern match only and must not be reported as fact' },
    motion: { label: 'observed (sampled)', static: d.motionStatic, scroll: primary.scroll, hover: primary.hover, frames: primary.frames, sampledViewport: primary.viewport },
    responsive: { perViewport: responsive, whatChanged: changes },
    performance: { note: 'single unthrottled lab run per viewport; not comparable to field data', perViewport: vps.filter((v) => v.performance).map((v) => ({ viewport: v.viewport, ...v.performance })) },
    quality: { perViewport: qual.map((v) => ({ viewport: v.viewport, ...v.quality })) },
    screenshots: vps.filter((v) => v.dom).flatMap((v) => [`${v.viewport}-fold.png`, `${v.viewport}-full.png`, ...(v.frames || []).map((f) => f.file)]),
    fullPage: vps.filter((v) => v.fullPage).map((v) => ({ viewport: v.viewport, ...v.fullPage })),
    notVerified: ['Hover/focus/active states beyond sampled nav links and buttons', 'Interactions that need clicks, logins or forms (never performed)', 'Scroll motion between sampled steps; easing curves of JS-driven animation', 'Behaviour on real devices, other browsers, throttled networks or field performance', 'Dark mode, localisation, A/B variants and geo-specific content', 'Server-side stack not exposed by headers, globals or script URLs', 'Content below lazy-load triggers that did not fire during sampling'],
  };
}

// ---------------------------------------------------------------- summary
function summarise(r) {
  const L = []; const m = r.meta;
  const p = Object.values(r.visual)[0]; const t = p.typography;
  const hexes = (arr, n = 6) => arr.slice(0, n).map((x) => `${x.value} (${x.count})`).join(', ') || 'none';
  L.push(`# Inspection summary: ${m.title ? m.title.slice(0, 70) : m.finalUrl}`);
  L.push(`- URL: ${m.url}${m.finalUrl !== m.url ? ` -> ${m.finalUrl}` : ''} | status ${m.status} | ${m.date} | robots: ${m.robots.allowed ? 'allowed' : 'DISALLOWED'}${m.robots.rule ? ` (${m.robots.rule})` : ''}`);
  L.push(`- Tools: ${m.tools.playwright}, Chromium ${m.tools.chromium}, ${m.tools.inspector}`);
  L.push(`## Visual (${Object.keys(r.visual)[0]}, observed)`);
  L.push(`- Text colours: ${hexes(p.palette.text)}`);
  L.push(`- Backgrounds: ${hexes(p.palette.background)}`);
  L.push(`- Borders: ${hexes(p.palette.border, 4)}`);
  L.push(`- Body: ${t.body.fontFamily.split(',')[0]} ${t.body.fontSize}/${t.body.lineHeight} w${t.body.fontWeight}, color ${t.body.color}, bg ${t.body.effectiveBackground}`);
  if (t.h1) L.push(`- h1: ${t.h1.fontFamily.split(',')[0]} ${t.h1.fontSize}/${t.h1.lineHeight} w${t.h1.fontWeight} ls ${t.h1.letterSpacing}`);
  if (t.h2) L.push(`- h2: ${t.h2.fontSize} w${t.h2.fontWeight}; button: ${t.button ? `${t.button.fontSize} w${t.button.fontWeight} bg ${t.button.background}` : 'none found'}`);
  L.push(`- Families in use: ${p.fontFamiliesInUse.slice(0, 4).map((f) => f.family).join(', ')}; loaded faces: ${p.fontsLoaded.filter((f) => f.status === 'loaded').length}/${p.fontsLoaded.length}`);
  L.push(`- Container: ${p.container ? `${p.container.width}px (${p.container.tag}${p.container.maxWidth !== 'none' ? ', max-width ' + p.container.maxWidth : ''})` : 'no centered container detected (full-bleed or fluid)'}`);
  L.push(`- Radius: ${p.borderRadius.slice(0, 4).map((x) => x.value).join(', ') || 'none'} | shadows: ${p.boxShadows.length} distinct | spacing: ${p.spacing.slice(0, 6).map((x) => x.value).join(', ')}`);
  L.push(`- CSS custom properties on :root: ${p.cssVariablesTotal}`);
  const s = r.structure;
  L.push('## Structure');
  L.push(`- Landmarks h/n/m/f: ${s.landmarks.header}/${s.landmarks.nav}/${s.landmarks.main}/${s.landmarks.footer}; images ${s.images.total} (lazy ${s.images.lazy}), video ${s.videos.length}, canvas ${s.canvases}, forms ${s.forms.length}, tables ${s.tables}`);
  L.push(`- Nav: ${s.navLinks.slice(0, 8).join(' | ') || 'none'}`);
  L.push(`- CTAs: ${s.ctaLabels.slice(0, 6).map((c) => c.label).join(' | ') || 'none'}`);
  const linked = s.ctaLabels.filter((c) => c.href).slice(0, 6); if (linked.length) L.push(`- CTA targets (inspect a linked demo page directly; the inspector never clicks): ${linked.map((c) => `${c.label} -> ${c.href}`).join(' | ')}`);
  const mo = r.motion; const ms = mo.static;
  L.push('## Motion (observed (sampled))');
  L.push(`- prefers-reduced-motion rules: ${ms.reducedMotionRules.present ? 'present' : 'not found'}${ms.reducedMotionRules.unreadableSheets ? ` (${ms.reducedMotionRules.unreadableSheets} unreadable sheets)` : ''}`);
  L.push(`- Transitions: ${ms.transitionDurations.slice(0, 3).map((x) => `${x.value} x${x.count}`).join(', ') || 'none'}; easings: ${ms.transitionEasings.slice(0, 2).map((x) => x.value).join(' ; ') || 'none'}`);
  L.push(`- CSS animations: ${ms.animationNames.slice(0, 5).map((x) => x.value).join(', ') || 'none'}; fixed/sticky: ${ms.fixedOrSticky.length}; scroll-snap: ${ms.scrollSnapElements}; smooth-scroll lib: ${ms.smoothScrollLibrary.join(', ') || 'none detected'}`);
  if (mo.scroll) {
    L.push(`- Scroll sampling (${mo.scroll.steps} steps over ${mo.scroll.scrollRange}px, ${mo.scroll.tracked} elements): ${mo.scroll.changedCount} changed`);
    mo.scroll.changedElements.slice(0, 4).forEach((c) => L.push(`  - ${c.element.slice(0, 50)}: ${c.changes.join(', ')}; ${c.pattern}`));
    const mx = Math.max(...mo.scroll.animationCountPerStep.map((x) => x.total)); L.push(`- Max document.getAnimations() count: ${mx}`);
  }
  if (mo.hover) L.push(`- Hover: ${mo.hover.filter((h) => h.changed).length}/${mo.hover.length} sampled nav links/buttons changed style`);
  L.push('## Technology evidence');
  const ver = r.technology.items.filter((x) => x.confidence === 'verified'), inf = r.technology.items.filter((x) => x.confidence === 'inferred');
  L.push(`- VERIFIED: ${ver.map((x) => `${x.name} [${x.evidence.slice(0, 50)}]`).join('; ') || 'none'}`);
  L.push(`- INFERRED (not fact): ${inf.map((x) => x.name).join('; ') || 'none'}`);
  L.push('## Responsive');
  r.responsive.perViewport.forEach((v) => L.push(`- ${v.viewport}: nav links ${v.visibleNavLinks}, menu button ${v.menuButton}, overflow ${v.horizontalOverflow}, h1 ${v.h1FontSize}, container ${v.containerWidth ?? 'full-bleed'}`));
  r.responsive.whatChanged.slice(0, 4).forEach((c) => L.push(`- changed: ${c}`));
  const pf = r.performance.perViewport[0];
  if (pf) L.push(`- Lab perf (${pf.viewport}, 1 unthrottled run): FCP ${pf.fcpMs}ms, LCP ${pf.lcpMs}ms, CLS ${pf.cls}, ${pf.requests} req, ${(pf.transferBytes / 1024).toFixed(0)} KB (JS ${(pf.jsBytes / 1024).toFixed(0)} KB)`);
  const q = r.quality.perViewport[0]; if (q) L.push(`- Console errors ${q.consoleErrorCount}, failed requests ${q.failedRequestCount}`);
  L.push('## Not verified');
  r.notVerified.slice(0, 5).forEach((n) => L.push(`- ${n}`));
  return L.join('\n');
}

// ---------------------------------------------------------------- main
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { console.log(USAGE); return 0; }
  if (!opts.url) throw new Exit(2, `--url is required\n${USAGE}`);
  let u; try { u = new URL(opts.url); } catch { throw new Exit(2, `invalid --url: ${opts.url}`); }
  if (!/^https?:$/.test(u.protocol)) throw new Exit(2, 'only http(s) URLs are supported');
  for (const v of opts.viewports) if (!VIEWPORTS[v]) throw new Exit(2, `unknown viewport "${v}" (use desktop,tablet,mobile)`);
  if (!opts.viewports.length) throw new Exit(2, 'no viewports given');
  if (!Number.isFinite(opts.scrollSteps) || opts.scrollSteps < 1 || opts.scrollSteps > 60) throw new Exit(2, '--scroll-steps must be 1..60');
  if (!Number.isFinite(opts.frames) || opts.frames < 0 || opts.frames > 20) throw new Exit(2, '--frames must be 0..20');
  if (opts.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(opts.id)) throw new Exit(2, '--id must be kebab-case');

  const date = new Date().toISOString().slice(0, 10);
  const hostSlug = u.host.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const outDir = path.resolve(opts.out || path.join('.ship-anything', 'cache', 'references', hostSlug, date));

  log(`robots.txt check for ${u.origin}`);
  const robots = await checkRobots(u.href);
  if (!robots.allowed) throw new Exit(4, `REFUSED: robots.txt disallows ${robots.target} for ${robots.group === TOOL ? TOOL : '*'} (${robots.rule}). The page was not loaded. There is no override; use official docs, a public demo, or user-provided screenshots instead.`);

  const pw = await loadPlaywright();
  fs.mkdirSync(outDir, { recursive: true });
  let browser;
  try { browser = await pw.chromium.launch({ headless: true, timeout: 30000 }); }
  catch (e) { throw new Exit(3, `Could not launch Chromium: ${e.message.split('\n')[0]}\nFix: npx playwright install chromium (in a scratch directory)`); }
  const results = [];
  let meta;
  try {
    const cv = browser.version();
    const ctxInfo = { ua: `Mozilla/5.0 (compatible; ${TOOL}/${TOOL_VERSION}; Chromium/${cv}; one-page read-only visit)` };
    for (let i = 0; i < opts.viewports.length; i++) {
      if (i > 0) await sleep(2500);
      const vp = await inspectViewport(browser, opts.viewports[i], opts, ctxInfo, results.filter((r) => r.dom).length === 0, outDir);
      results.push(vp);
      if (vp.blocked || vp.httpError) break;
      if (i === 0) { // re-check robots if redirected to another origin or path
        const f = new URL(vp.finalUrl);
        if (f.origin !== u.origin || f.pathname !== u.pathname) { log(`redirected to ${vp.finalUrl}; re-checking robots`); const r2 = await checkRobots(vp.finalUrl); if (!r2.allowed) throw new Exit(4, `REFUSED: redirect target ${vp.finalUrl} is disallowed by robots.txt (${r2.rule}). Collected data discarded.`); }
      }
    }
    const first = results[0];
    meta = { id: opts.id || null, url: opts.url, finalUrl: first.finalUrl, status: first.status, title: first.title, metaDescription: null, date, tools: { inspector: `${TOOL}@${TOOL_VERSION}`, playwright: pw.version, chromium: cv, node: process.version }, robots: { allowed: robots.allowed, rule: robots.rule, status: robots.status, robotsUrl: robots.robotsUrl, userAgentToken: TOOL }, blocked: !!first.blocked, userAgent: ctxInfo.ua, viewportsRequested: opts.viewports };
    if (first.blocked) { fs.writeFileSync(path.join(outDir, 'inspection.json'), JSON.stringify({ meta, blocked: true, evidence: first.blockEvidence }, null, 2)); throw new Exit(5, `BLOCKED: the site served a bot challenge or block page (${first.blockEvidence}). Not retrying and not evading. Use a public demo, docs, or user-provided screenshots.`); }
    if (first.httpError) throw new Exit(5, `navigation returned HTTP ${first.httpError} for ${opts.url}`);
  } finally { try { await withTimeout(browser.close(), 10000, 'close'); } catch {} }
  const data = aggregate(meta, results);
  // meta description from DOM is collected via a tiny extra field
  data.meta.metaDescription = results[0].dom.metaDescription ?? null;
  fs.writeFileSync(path.join(outDir, 'inspection.json'), JSON.stringify(data, null, 2));
  log(`wrote ${path.join(outDir, 'inspection.json')}`);
  const summary = summarise(data);
  if (opts.json) { console.log(JSON.stringify(data, null, 2)); if (opts.summary) console.error(summary); }
  else if (opts.summary) console.log(summary);
  else console.log(`OK ${outDir}\n  inspection.json + ${data.screenshots.length} screenshots (gitignored cache; never commit)`);
  return 0;
}

const watchdog = setTimeout(() => { console.error('[inspect] watchdog: exceeded overall time limit'); process.exit(5); }, WATCHDOG_MS);
main().then((c) => { clearTimeout(watchdog); process.exit(c); }).catch((e) => {
  clearTimeout(watchdog);
  if (e instanceof Exit) { console.error(e.message); process.exit(e.code); }
  console.error('Unexpected error:', e?.stack || e); process.exit(5);
});
