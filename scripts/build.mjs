#!/usr/bin/env node
/*
 * Semplicemente.io portfolio
 * Created, designed and developed by Semplicemente.io - https://semplicemente.io/
 * Copyright (C) 2026 Semplicemente.io. Licensed under the GNU AGPL v3 with additional terms (see LICENSE and NOTICE):
 * any reuse must keep a visible credit to Semplicemente.io with a link to https://semplicemente.io/.
 */
// Costruisce il sito nella cartella _site, pronta da pubblicare su GitHub Pages.
// Nessuna dipendenza: serve solo Node 20 o piu' recente.
//
// I testi della pagina sono gia' scritti in index.html (in inglese).
// L'elenco dei progetti invece arriva da https://semplicemente.io/ (index.html + translations.js):
// lo script lo legge, scrive le card e la data dell'ultimo aggiornamento.
//
// Se il sito principale non risponde o la lista sembra rotta, usa i progetti dell'ultima
// pubblicazione (site-data.json del sito gia' online). Se non c'e' nemmeno quella,
// si ferma con un errore e resta online la versione precedente.
//
// Uso:
//   node scripts/build.mjs                    legge https://semplicemente.io/
//   node scripts/build.mjs --from-dir DIR     legge i file locali del sito principale
// Variabile PAGES_URL: indirizzo del sito gia' pubblicato (la imposta la GitHub Action).

import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SOURCE = 'https://semplicemente.io/';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const STATIC_FILES = ['style.css', 'script.js', 'fonts', 'images', 'LICENSE', 'NOTICE'];
const LANGS = ['en'];   // la pagina e' solo in inglese
const MIN_PROJECTS = 5;      // sotto questa soglia la lista e' considerata rotta
const MIN_RATIO = 0.5;       // e anche se perde piu' di meta' dei progetti di prima
// NOT_BEST e la funzione featuredLinks sono piu' sotto, insieme all'estrazione dei progetti.

const ICON_GITHUB = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                    stroke-linecap="round" stroke-linejoin="round">
                                    <path
                                        d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22">
                                    </path>
                                </svg>`;
const ICON_WEB = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                    stroke-linejoin="round">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                    <polyline points="15 3 21 3 21 9"></polyline>
                                    <line x1="10" y1="14" x2="21" y2="3"></line>
                                </svg>`;

const args = process.argv.slice(2);
const fromDirIdx = args.indexOf('--from-dir');
const fromDir = fromDirIdx >= 0 ? path.resolve(args[fromDirIdx + 1] || '') : null;
const pagesUrl = process.env.PAGES_URL ? process.env.PAGES_URL.replace(/\/?$/, '/') : null;
// Indirizzo pubblico di questa copia: canonical, Open Graph, robots.txt e sitemap.xml
const SITE_URL = pagesUrl || 'https://semplicementeio.github.io/';

// ---------- lettura · © 2026 Semplicemente.io ----------
async function getText(name) {
    if (fromDir) return readFile(path.join(fromDir, name), 'utf8');
    const res = await fetch(new URL(name, SOURCE), {
        headers: {
            'User-Agent': 'semplicemente-portfolio-mirror (GitHub Pages; once a day)',
            // Chiave segreta (secret MIRROR_TOKEN su GitHub): permette a Cloudflare di riconoscere
            // questa richiesta e di non bloccarla come se fosse un bot.
            ...(process.env.MIRROR_TOKEN ? { 'X-Mirror-Token': process.env.MIRROR_TOKEN } : {}),
        },
        signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return res.text();
}

// ---------- utilita' · © 2026 Semplicemente.io ----------
function decode(s) {
    return String(s)
        .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&');
}
function plain(html) {
    return decode(String(html).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}
function attr(tag, name) {
    const m = String(tag).match(new RegExp('\\s' + name + '="([^"]*)"'));
    return m ? decode(m[1]) : null;
}
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function slug(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// ---------- estrazione · © 2026 Semplicemente.io ----------
function parseTranslations(src) {
    const start = src.indexOf('{');
    const end = src.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('translations.js: formato non riconosciuto');
    const data = JSON.parse(src.slice(start, end + 1));   // solo dati: il file non viene eseguito
    for (const lang of LANGS) if (!data[lang]) throw new Error(`translations.js: manca la lingua ${lang}`);
    return data;
}

// Link dei progetti in evidenza nella sezione in alto della home ("I miei progetti").
// Sono questi i progetti del filtro "I migliori".
// NOT_BEST: progetti in evidenza sul sito principale che qui NON vanno tra "I migliori".
const NOT_BEST = ['metadata'];
function featuredLinks(html) {
    const start = html.indexOf('<section id="journey"');
    const end = html.indexOf('id="projects"', start);
    if (start < 0 || end < 0) throw new Error('index.html: sezione dei progetti in evidenza non trovata');
    const links = new Set();
    for (const m of html.slice(start, end).matchAll(/href="([^"#]+)"/g)) links.add(new URL(decode(m[1]), SOURCE).href);
    return links;
}

function parseProjects(html, dict) {
    const featured = featuredLinks(html);
    const start = html.indexOf('id="projects-container"');
    if (start < 0) throw new Error('index.html: contenitore dei progetti non trovato');
    const end = html.indexOf('id="projects-more"', start);
    const section = html.slice(start, end > 0 ? end : undefined);
    const chunks = section.split(/(?=<div class="project-card\b)/).slice(1);

    const text = (key, fallback) => {
        const out = {};
        for (const lang of LANGS) {
            const v = key && (dict[lang][key] || dict.it[key]);
            out[lang] = v ? plain(v) : fallback;
        }
        return out;
    };

    const seen = new Set();
    return chunks.map((chunk) => {
        const open = chunk.match(/^<div[^>]*>/)[0];
        const h3 = chunk.match(/<h3(\s[^>]*)?>([\s\S]*?)<\/h3>/);
        const p = chunk.match(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/);   // \s: non confondere con <path>
        if (!h3) throw new Error('una card non ha il titolo');

        const titleFallback = plain(h3[2]);
        let id = slug(attr(open, 'data-project') || titleFallback);
        while (seen.has(id)) id += '-2';
        seen.add(id);

        const project = {
            id,
            categories: (attr(open, 'data-category') || '').split(/\s+/).filter((c) => c && c !== 'best'),
            title: text(attr(h3[1] || '', 'data-i18n'), titleFallback),
            desc: text(p && attr(p[1] || '', 'data-i18n'), p ? plain(p[2]) : ''),
            tags: [...chunk.matchAll(/<span class="tag-[^"]*">([\s\S]*?)<\/span>/g)].map((m) => plain(m[1])).filter(Boolean),
            links: {},
        };

        for (const m of chunk.matchAll(/<a\s[^>]*>/g)) {
            const href = attr(m[0].slice(2), 'href');
            if (!href || href.startsWith('#') || href.startsWith('mailto:')) continue;
            const url = new URL(href, SOURCE);
            if (!/^https?:$/.test(url.protocol)) continue;
            if (url.hostname === 'semplicemente.io' && /^\/projects\/[^/]+\.html$/.test(url.pathname)) project.links.caseStudy ??= url.href;
            else if (url.hostname === 'github.com') project.links.repo ??= url.href;
            else project.links.url ??= url.href;
        }
        if (!NOT_BEST.includes(id) && Object.values(project.links).some((href) => featured.has(href))) project.categories.push('best');
        return project;
    });
}

function validate(projects, previous) {
    if (projects.length < MIN_PROJECTS) throw new Error(`trovati solo ${projects.length} progetti: lista scartata`);
    if (previous && projects.length < Math.ceil(previous.length * MIN_RATIO)) {
        throw new Error(`da ${previous.length} a ${projects.length} progetti: calo sospetto, lista scartata`);
    }
    if (!projects.some((p) => p.categories.includes('best'))) throw new Error('nessun progetto in evidenza trovato');
    for (const p of projects) {
        for (const lang of LANGS) if (!p.title[lang]) throw new Error(`il progetto "${p.id}" non ha un titolo`);
    }
}

// ---------- scheda di un progetto (stesso HTML delle card originali) · © 2026 Semplicemente.io ----------
function renderCard(p) {
    const caseStudy = p.links.caseStudy;
    const link = p.links.url || p.links.repo;
    const isRepo = !p.links.url && !!p.links.repo;

    const cls = caseStudy ? 'project-card project-card-clickable' : 'project-card';
    const click = caseStudy ? ` data-href="${esc(caseStudy)}"` : '';   // il click sulla card lo gestisce script.js
    const title = caseStudy
        ? `<h3 class="project-title">
                                <a href="${esc(caseStudy)}" class="project-title-anchor">${esc(p.title.en)}</a>
                            </h3>`
        : `<h3 class="project-title">${esc(p.title.en)}</h3>`;
    const icon = !link ? '' : `
                            <a href="${esc(link)}" target="_blank" rel="noopener noreferrer"
                                class="project-title-link" aria-label="${isRepo ? 'GitHub' : 'Website'}" title="${isRepo ? 'GitHub' : 'Website'}">
                                ${isRepo ? ICON_GITHUB : ICON_WEB}
                            </a>`;
    const tags = p.tags.map((t) => `
                            <span class="project-tag">${esc(t)}</span>`).join('');

    return `
                <article class="${cls}" data-category="${esc(p.categories.join(' '))}"${click}>
                    <div class="project-content">
                        <div class="project-header">
                            ${title}${icon}
                        </div>
                        <p class="project-desc">${esc(p.desc.en)}</p>
                        <div class="project-tags">${tags}
                        </div>
                    </div>
                </article>
`;
}

// ---------- ultima pubblicazione · © 2026 Semplicemente.io ----------
async function loadPrevious() {
    try {
        if (pagesUrl) {
            const res = await fetch(new URL('site-data.json', pagesUrl), { signal: AbortSignal.timeout(20000) });
            if (!res.ok) return null;
            return await res.json();
        }
        return JSON.parse(await readFile(path.join(OUT, 'site-data.json'), 'utf8'));
    } catch {
        return null;   // prima pubblicazione
    }
}

// ---------- costruzione del sito · © 2026 Semplicemente.io ----------
function replaceBlock(page, name, content) {
    const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
    if (!re.test(page)) throw new Error(`index.html: segnaposto ${name} mancante`);
    return page.replace(re, (_, a, b) => a + content + b);
}

function renderPage(template, data) {
    const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' })
        .format(new Date(data.checkedAt));
    let page = replaceBlock(template, 'PROJECTS', data.projects.map(renderCard).join('') + '\n                ');
    page = page.replaceAll('{{site.url}}', SITE_URL);
    if (page.includes('{{')) throw new Error('index.html: segnaposto non sostituito');
    page = replaceBlock(page, 'UPDATED', `<span>Projects updated on <time datetime="${esc(data.checkedAt)}">${esc(date)}</time></span>`);
    return page;
}

// ---------- main · © 2026 Semplicemente.io ----------
async function main() {
    const template = await readFile(path.join(ROOT, 'index.html'), 'utf8');
    const previous = await loadPrevious();

    let projects, checkedAt;
    try {
        const [html, tr] = await Promise.all([getText('index.html'), getText('translations.js')]);
        projects = parseProjects(html, parseTranslations(tr));
        validate(projects, previous && previous.projects);
        checkedAt = new Date().toISOString();
    } catch (err) {
        console.log(`::warning::Progetti non aggiornati, uso quelli dell'ultima pubblicazione. Motivo: ${err.message}`);
        if (!previous || !previous.projects) throw new Error('nessun elenco di progetti disponibile');
        projects = previous.projects;
        checkedAt = previous.checkedAt;
    }

    const data = { source: SOURCE, checkedAt, projects };
    await rm(OUT, { recursive: true, force: true });
    await mkdir(OUT, { recursive: true });
    for (const f of STATIC_FILES) await cp(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
    await writeFile(path.join(OUT, 'index.html'), renderPage(template, data));
    await writeFile(path.join(OUT, 'site-data.json'), JSON.stringify(data) + '\n');
    await writeFile(path.join(OUT, '.nojekyll'), '');
    await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
    await writeFile(path.join(OUT, 'sitemap.xml'),
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        `  <url>\n    <loc>${SITE_URL}</loc>\n    <lastmod>${checkedAt.slice(0, 10)}</lastmod>\n  </url>\n</urlset>\n`);
    console.log(`Sito costruito in _site: ${projects.length} progetti, controllati il ${checkedAt}.`);
}

main().catch((err) => {
    // Nessun dato utilizzabile: la pubblicazione si ferma e resta online la versione precedente.
    console.log(`::error::Sito non costruito, resta online la versione precedente. Motivo: ${err.message}`);
    process.exitCode = 1;
});
