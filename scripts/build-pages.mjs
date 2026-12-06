// Generates /blog/, /blog/<slug>/, /feed.xml, /philanthropy/, /demo/ and /tools/ from content/, plus /film/,
// and refreshes the free-tools and latest-writing sections of index.html between their <!-- tools:start --> / <!-- tools:end -->
// and <!-- blog:start --> / <!-- blog:end --> markers.
// Posts are markdown with front matter in content/posts. `--drafts` includes draft posts (local preview).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { marked } from 'marked';

const INCLUDE_DRAFTS = process.argv.includes('--drafts');
const site = JSON.parse(readFileSync('content/site.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="/assets/icons.svg#i-${name}"></use></svg>`;
const longDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---------- content ----------
function parseFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('missing front matter');
  const meta = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  meta.tags = meta.tags ? meta.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
  meta.draft = meta.draft === 'true';
  return { meta, body: m[2] };
}
const posts = readdirSync('content/posts').filter(f => f.endsWith('.md')).map(f => {
  const { meta, body } = parseFrontMatter(readFileSync(`content/posts/${f}`, 'utf8'));
  const slug = f.replace(/\.md$/, '');
  // Inline SVG figures are not read, so they do not count towards reading time
  const prose = body.replace(/<figure[\s\S]*?<\/figure>/g, ' ');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return { slug, ...meta, body, prose, html: marked.parse(body), minutes: Math.max(1, Math.round(words / 230)), url: `${site.url}/blog/${slug}/` };
}).sort((a, b) => (a.date < b.date ? 1 : -1));
const published = posts.filter(p => !p.draft || INCLUDE_DRAFTS);
for (const p of posts) if (!p.topic) console.warn(`warning: content/posts/${p.slug}.md has no topic, so sorting the blog by topic lists it under "Other"`);

// ---------- shared shell ----------
const NAV = [['/#about', 'About'], ['/#engine', 'Neural engine'], ['/#projects', 'Work'], ['/blog/', 'Writing'], ['/tools/', 'Tools'], ['/#contact', 'Contact']];
const DRAWER_NAV = [['/#about', 'About'], ['/#engine', 'Neural engine'], ['/#experience', 'Experience'], ['/#ventures', 'Ventures'], ['/#projects', 'Work'], ['/blog/', 'Writing'], ['/tools/', 'Tools'], ['/philanthropy/', 'Philanthropy'], ['/#contact', 'Contact']];
const SOCIAL = [['mailto:contact@mohdshayan.com', 'Email', 'envelope-simple'], ['https://www.linkedin.com/in/shayanmohd', 'LinkedIn', 'linkedin-logo'], ['https://github.com/shayanmohd', 'GitHub', 'github-logo'], ['https://instagram.com/mohdshayanx', 'Instagram', 'instagram-logo'], ['https://x.com/mohdshayanX', 'X (Twitter)', 'x-logo'], ['https://www.reddit.com/user/mohdshayan', 'Reddit', 'reddit-logo']];
const textLinks = (cls) => SOCIAL.map(([h, l]) => `<a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''} class="${cls}">${l.replace(' (Twitter)', '')}</a>`).join('\n                    ');
const socialLinks = (cls) => SOCIAL.map(([h, l, i]) => `<a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''} class="${cls}" aria-label="${l}">${icon(i)}</a>`).join('\n                    ');

function header(active) {
  return `    <header id="nav" class="site-head">
        <div class="wrap head-row">
            <a href="/" class="wordmark">Mohd Shayan</a>
            <nav class="head-nav" aria-label="Primary">
${NAV.map(([h, l]) => `                <a href="${h}" class="nav-link${h === active ? ' active' : ''}"${h === active ? ' aria-current="page"' : ''}>${l}</a>`).join('\n')}
            </nav>
            <div class="head-tools">
                <button id="theme-toggle" class="icon-btn-round" aria-label="Dark mode" aria-pressed="false">
                    <svg class="icon" aria-hidden="true" data-theme-icon><use href="/assets/icons.svg#i-moon"></use></svg>
                </button>
                <button id="menu-btn" class="icon-btn-round lg:hidden" aria-label="Menu" aria-expanded="false" aria-controls="drawer">
                    <span class="burger" aria-hidden="true"><span></span><span></span><span></span></span>
                </button>
            </div>
        </div>
    </header>
    <div id="drawer" class="lg:hidden">
        <div class="panel" role="dialog" aria-modal="true" aria-label="Navigation">
            <div class="wrap pt-4 pb-10">
                <nav class="drawer-nav">
${[['/', 'Home'], ...DRAWER_NAV].map(([h, l]) => `                    <a href="${h}" class="drawer-link">${l}</a>`).join('\n')}
                </nav>
                <p class="links mt-8">
                    ${textLinks('link drawer-link')}
                </p>
            </div>
        </div>
    </div>`;
}
function footer() {
  return `    <footer class="site-foot">
        <div class="wrap foot-grid">
            <div>
                <a href="/" class="wordmark" style="color:var(--ink)">Mohd Shayan</a>
                <p class="meta">© 2026 Mohd Shayan, FRSA FRGS</p>
            </div>
            <nav class="foot-links" aria-label="Footer">
${[['/blog/', 'Writing'], ['/tools/', 'Free tools'], ['/philanthropy/', 'Philanthropy'], ['/film/', 'Film'], ['https://demo.mohdshayan.com/', 'Demos'], ['/subscribe/', 'Subscribe'], ['mailto:contact@mohdshayan.com', 'Email']].map(([h, l]) => `                <a href="${h}">${l}</a>`).join('\n')}
                <a href="/uploads/resume.pdf" download>Résumé</a>
            </nav>
        </div>
    </footer>`;
}
function shell({ title, description, path, active, body, jsonld, noindex = false, image = `${site.url}/assets/portrait.jpg`, canonical, scripts = [] }) {
  canonical = canonical || `${site.url}${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-PW8CPWM6');</script>
    <!-- End Google Tag Manager -->
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${path === '/blog/' ? '<meta name="follow.it-verification-code" content="rsyEqJ2kqDBhrcJdzLnd"/>\n    ' : ''}<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    ${noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="${path.startsWith('/blog/') && path !== '/blog/' ? 'article' : 'website'}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${image}">
    <meta property="og:site_name" content="Mohd Shayan">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${image}">
    <link rel="alternate" type="application/rss+xml" title="Mohd Shayan" href="${site.url}/feed.xml">
    <link rel="shortcut icon" href="/favicon.png" type="image/png">
    <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
    <meta name="theme-color" content="#ffffff">
    <meta name="msapplication-TileColor" content="#ffffff">
    <script>(function(){try{var m=document.cookie.match(/(?:^|; )theme=(dark|light)/);var s=m?m[1]:localStorage.getItem('theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();</script>
    <link rel="preload" href="/assets/fonts/archivo-normal-62-125-100-900-latin.woff2" as="font" type="font/woff2" crossorigin>${path.startsWith('/blog/') && path !== '/blog/' ? '\n    <link rel="preload" href="/assets/fonts/newsreader-normal-200-800-latin.woff2" as="font" type="font/woff2" crossorigin>' : ''}
    <link rel="stylesheet" href="/assets/site.css">
${jsonld ? `    <script type="application/ld+json">\n${JSON.stringify(jsonld, null, 2).split('\n').map(l => '    ' + l).join('\n')}\n    </script>` : ''}
</head>
<body class="bg-paper text-body antialiased">
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PW8CPWM6"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
    <a href="#main" class="skip-link">Skip to content</a>
${header(active)}
    <main id="main">
${body}
    </main>
${footer()}
    <script src="/assets/site.js" defer></script>
${scripts.map(src => `    <script type="module" src="${src}"></script>\n`).join('')}</body>
</html>
`;
}

// ---------- blocks ----------
function subscribe(compact = false, rssLink = true) {
  const nl = site.newsletter || {};
  const action = nl.action || (nl.provider === 'buttondown' && nl.username ? `https://buttondown.com/api/emails/embed-subscribe/${nl.username}` : '');
  const field = nl.emailField || 'email';
  const form = action ? `
                <form class="subscribe flex flex-col sm:flex-row gap-3 mt-6 max-w-md" action="${action}" method="post" target="_blank" rel="noopener">
                    <label for="nl-email" class="sr-only">Email address</label>
                    <input type="email" name="${field}" id="nl-email" placeholder="you@example.com" required autocomplete="email">
                    <button type="submit" class="btn-ink shrink-0">Subscribe</button>
                </form>
                <p class="meta mt-3">One email per new post. Unsubscribe any time.</p>` : `
                <!-- Email subscription: set newsletter.action in content/site.json and run npm run build -->`;
  return `            <div class="${compact ? 'mt-16' : 'mt-20'} pt-10 border-t border-hairline">
                <h2 class="h3">Get new posts by email</h2>
                <p class="text-body mt-2 max-w-xl">Occasional essays on engineering, AI, and building for people technology leaves out.</p>${form}
                ${rssLink ? `<p class="links mt-5"><a href="/subscribe/" class="link">Or follow the RSS feed</a></p>` : ''}
            </div>`;
}
const pageHead = (h1, lead, meta = '') => `        <section class="page-head pb-10">
            <div class="wrap">
                ${meta ? `<p class="meta">${meta}</p>` : ''}
                <h1 class="h2 ${meta ? 'mt-4' : ''} max-w-5xl balance">${h1}</h1>
                ${lead ? `<p class="lead mt-6 max-w-3xl">${lead}</p>` : ''}
            </div>
        </section>`;

// ---------- blog index ----------
// Sort options for the blog index; the default (first) matches the order the page is built in.
const BLOG_SORTS = [['newest', 'Newest first'], ['oldest', 'Oldest first'], ['title', 'Title: A to Z'], ['topic', 'Topic'], ['longest', 'Longest read first'], ['shortest', 'Shortest read first']];

function blogIndex() {
  // The sort bar stays hidden until site.js wires it up, so without JavaScript the list is simply newest first.
  const sortBar = published.length > 1 ? `            <div class="blog-sort mt-4" hidden>
                <label for="blog-sort" class="meta">Sort by</label>
                <span class="select-wrap">
                    <select id="blog-sort" class="select">
${BLOG_SORTS.map(([v, l]) => `                        <option value="${v}">${l}</option>`).join('\n')}
                    </select>
                    ${icon('caret-down', 'select-caret')}
                </span>
                <p id="blog-sort-status" class="sr-only" aria-live="polite"></p>
            </div>\n` : '';
  const list = published.length ? `${sortBar}            <ul id="post-list" class="ruled-list border-t border-hairline mt-4">
${published.map(p => `                <li data-date="${p.date}" data-title="${esc(p.title)}" data-topic="${esc(p.topic || 'Other')}" data-minutes="${p.minutes}">
                    <div class="grid md:grid-cols-[200px_1fr] gap-x-10 gap-y-3">
                        <p class="meta pt-1">${longDate(p.date)}<br>${p.minutes} min read</p>
                        <div>
                            <h2 class="h3"><a href="/blog/${p.slug}/" class="hover:underline underline-offset-4 decoration-1">${esc(p.title)}</a>${p.draft ? ' <span class="meta ml-2">(draft)</span>' : ''}</h2>
                            <p class="text-body mt-2 max-w-[62ch]">${esc(p.summary)}</p>
                            ${p.topic ? `<p class="meta mt-3">${esc(p.topic)}</p>` : ''}
                        </div>
                    </div>
                </li>`).join('\n')}
            </ul>` : `            <div class="mt-4">
                <p class="text-body">The first essays are being written. Subscribe below and they will reach you when they are published.</p>
            </div>`;
  const body = `${pageHead('Writing', 'Notes on engineering, AI, and building for people technology leaves out.')}
        <section class="pb-24">
            <div class="wrap">
${list}
${subscribe(true)}
            </div>
        </section>`;
  return shell({ title: 'Writing | Mohd Shayan', description: 'Essays and notes by Mohd Shayan on engineering, AI, and building technology with purpose.', path: '/blog/', active: '/blog/', body,
    jsonld: { '@context': 'https://schema.org', '@type': 'Blog', '@id': `${site.url}/blog/#blog`, url: `${site.url}/blog/`, name: 'Mohd Shayan: Writing', author: { '@id': `${site.url}/#person` }, publisher: { '@id': `${site.url}/#person` }, inLanguage: 'en',
      blogPost: published.filter(p => !p.draft).map(p => ({ '@type': 'BlogPosting', '@id': `${p.url}#post`, headline: p.title, url: p.url, datePublished: p.date })) } });
}

// ---------- post ----------
// Right-hand column on wide screens (hidden below lg): a short author card that stays in view while reading.
function postAside() {
  return `                <aside class="post-aside hidden lg:block" aria-label="About the author">
                    <div class="post-aside-inner">
                        <img src="/assets/avatar-160.webp" alt="" width="64" height="64" loading="lazy" decoding="async" class="w-14 h-14 rounded-full object-cover bg-panel grayscale">
                        <p class="card-title mt-4">Mohd Shayan</p>
                        <p class="text-body mt-2">Product engineer in New Delhi, and founder and CEO of <a href="/#ventures" class="link">SocialSure Private Limited</a>, an AI-first company.</p>
                        <p class="links mt-4"><a href="/#about" class="link">About him</a><a href="/subscribe/" class="link">Subscribe</a></p>
                    </div>
                </aside>`;
}

function postPage(p) {
  const body = `        <article>
${pageHead(esc(p.title), esc(p.summary), `<time datetime="${p.date}">${longDate(p.date)}</time>, ${p.minutes} minute read${p.topic ? `, filed under ${esc(p.topic)}` : ''}`)}
            <div class="wrap pb-24">
                <div class="post-layout">
                <div class="min-w-0">
                <div class="prose">
${p.html}
                </div>
                ${p.tags.length ? `<p class="meta mt-12">Tagged ${p.tags.map(esc).join(', ')}</p>` : ''}
                <div class="border-t border-hairline mt-6 pt-6 flex flex-wrap items-center justify-between gap-4">
                    <p class="links"><a href="/blog/" class="link">All writing</a></p>
                    <p class="meta">Written by Mohd Shayan</p>
                </div>
                </div>
${postAside()}
                </div>
${subscribe()}
            </div>
        </article>`;
  return shell({ title: `${p.title} | Mohd Shayan`, description: p.summary, path: `/blog/${p.slug}/`, active: '/blog/', body, noindex: p.draft,
    jsonld: { '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${p.url}#post`, headline: p.title, description: p.summary, url: p.url, mainEntityOfPage: p.url, datePublished: p.date, dateModified: p.date,
      author: { '@type': 'Person', '@id': `${site.url}/#person`, name: site.author, url: site.url }, publisher: { '@id': `${site.url}/#person` }, isPartOf: { '@id': `${site.url}/blog/#blog` }, keywords: p.tags.join(', '), inLanguage: 'en', wordCount: p.prose.split(/\s+/).length } });
}

// ---------- feed ----------
// Feed readers and email do not load the site's CSS, so inline SVG figures would render as black shapes.
// Each figure becomes a one-line pointer back to the post instead.
function feedHtml(p) {
  return p.html
    .replace(/<figure class="chart">[\s\S]*?<\/figure>/g, m => {
      const title = (m.match(/<title[^>]*>([^<]*)<\/title>/) || ['', 'Figure'])[1].trim();
      return `<p><em>Figure: ${title}. <a href="${p.url}">View it on mohdshayan.com</a></em></p>`;
    })
    .replace(/src="\//g, `src="${site.url}/`).replace(/href="\//g, `href="${site.url}/`);
}
function feed() {
  const items = published.filter(p => !p.draft);
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Mohd Shayan</title>
    <link>${site.url}/blog/</link>
    <description>Essays and notes by Mohd Shayan on engineering, AI, and building technology with purpose.</description>
    <language>en</language>
    <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items.map(p => `    <item>
      <title>${x(p.title)}</title>
      <link>${p.url}</link>
      <guid isPermaLink="true">${p.url}</guid>
      <pubDate>${new Date(p.date + 'T09:00:00Z').toUTCString()}</pubDate>
      <description>${x(p.summary)}</description>
      <content:encoded><![CDATA[${feedHtml(p)}]]></content:encoded>
    </item>`).join('\n')}
  </channel>
</rss>
`;
}

// ---------- philanthropy gallery ----------
function galleryPage() {
  const g = JSON.parse(readFileSync('content/philanthropy/gallery.json', 'utf8'));
  const items = g.items || [];
  const tile = (it, i) => {
    const isVideo = it.type === 'video';
    const video = isVideo ? (it.provider === 'vimeo' ? `https://player.vimeo.com/video/${it.id}` : `https://www.youtube-nocookie.com/embed/${it.id}`) : '';
    const src = isVideo ? it.poster : it.src;
    return `                <a href="${isVideo ? video : it.src}" class="gallery-item${it.wide ? ' wide' : ''}" data-lightbox data-caption="${esc(it.caption || '')}"${isVideo ? ` data-video="${video}"` : ` data-full="${it.src}"`}>
                    <img src="${src}" alt="${esc(it.alt)}" loading="${i < 3 ? 'eager' : 'lazy'}">
                    ${isVideo ? `<span class="play" aria-hidden="true"><span>${icon('play', 'text-xl')}</span></span>` : ''}
                    ${it.caption ? `<figcaption>${esc(it.caption)}</figcaption>` : ''}
                </a>`;
  };
  const grid = items.length ? `            <div class="gallery${items.length === 1 ? ' single' : ''} mt-12">\n${items.map(tile).join('\n')}\n            </div>
            <dialog id="lightbox" class="lightbox" aria-label="Media viewer">
                <div class="frame">
                    <img alt="" hidden>
                    <iframe title="Video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen hidden></iframe>
                    <button type="button" class="lb-btn" style="left:.75rem" data-prev aria-label="Previous">${icon('arrow-left')}</button>
                    <button type="button" class="lb-btn" style="right:.75rem" data-next aria-label="Next">${icon('arrow-right')}</button>
                    <button type="button" class="lb-close" data-close aria-label="Close">${icon('x')}</button>
                </div>
                <p class="meta text-center mt-3" style="color:rgba(255,255,255,0.75);" data-caption></p>
            </dialog>` : `            <div class="mt-12">
                <p class="text-body">Photographs and video from this work are being added.</p>
            </div>`;
  const body = `${pageHead('Philanthropy', 'Photographs and video from Mohd Shayan\'s work with children in need.')}
        <section class="pb-24">
            <div class="wrap">
                <div class="copy">
                    <p>Alongside his work in technology, Mohd Shayan dedicates time and resources to the children who need it most. He supports causes that open doors for young people, because talent is universal, but opportunity is not.</p>
                    <p>From funding education and nutrition to bridging the digital divide, his goal is simple: help more children get a fair start, and the means to build their own future.</p>
                </div>
${grid}
            </div>
        </section>`;
  return shell({ title: 'Philanthropy | Mohd Shayan', description: 'Photographs and video from Mohd Shayan\'s work supporting children in need: education, nutrition, digital access, and opportunity.', path: '/philanthropy/', active: '/philanthropy/', body,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${site.url}/philanthropy/#page`, url: `${site.url}/philanthropy/`, name: 'Philanthropy: Giving Back to Children in Need', about: { '@id': `${site.url}/#person` }, inLanguage: 'en',
      hasPart: items.filter(i => i.type !== 'video').map(i => ({ '@type': 'ImageObject', contentUrl: `${site.url}${i.src}`, caption: i.caption || i.alt })) } });
}

// ---------- demo hub ----------
function demoPage() {
  const demos = JSON.parse(readFileSync('content/demos.json', 'utf8'));
  const body = `${pageHead('Live demos', 'Working software you can open right now. Each one runs in the browser.')}
        <section class="pb-24">
            <div class="wrap">
                <div class="work-grid mt-4">
${demos.map(d => `                    <article class="work-item">
                        <a class="work-shot" href="${d.url}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img src="${d.image}" alt="" loading="lazy" width="1200" height="750"></a>
                        <div class="work-name"><h2 class="h3"><a href="${d.url}" target="_blank" rel="noopener noreferrer" class="link">${esc(d.title)}</a></h2></div>
                        <p>${esc(d.text)}</p>
                    </article>`).join('\n')}
                </div>
            </div>
        </section>`;
  return shell({ title: 'Live demos | Mohd Shayan', description: 'Live, browser-based demos of software built by Mohd Shayan: CustomGlide CRM, QR ticketing, Shayanomaly, deAIfy, and more.', path: '/demo/', active: '', body, canonical: 'https://demo.mohdshayan.com/',
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${site.url}/demo/#page`, url: `${site.url}/demo/`, name: 'Live demos', about: { '@id': `${site.url}/#person` }, inLanguage: 'en',
      hasPart: demos.map(d => ({ '@type': 'SoftwareApplication', name: d.title, url: d.url, applicationCategory: 'WebApplication' })) } });
}

// ---------- subscribe ----------
function subscribePage() {
  const feedUrl = `${site.url}/feed.xml`;
  const body = `${pageHead('Subscribe', 'Get new posts by email, or follow them in a feed reader.')}
        <section class="pb-24">
            <div class="wrap">
${subscribe(true, false).replace('mt-16', 'mt-2')}
            <div class="mt-16 pt-10 border-t border-hairline">
                <h2 class="h3">Follow in a feed reader</h2>
                <p class="text-body mt-2 max-w-xl">Paste this address into a feed reader such as Feedly, Inoreader, or NetNewsWire, and new posts will show up there.</p>
                <div class="subscribe flex flex-col sm:flex-row gap-3 mt-6 max-w-xl">
                    <label for="feed-url" class="sr-only">Feed address</label>
                    <input type="text" id="feed-url" value="${feedUrl}" readonly>
                    <button type="button" class="btn-ghost shrink-0" data-copy="feed-url">Copy</button>
                </div>
                <p id="feed-url-status" class="meta mt-3" aria-live="polite"></p>
            </div>
            </div>
        </section>`;
  return shell({ title: 'Subscribe | Mohd Shayan', description: 'Get new posts by Mohd Shayan by email or in a feed reader.', path: '/subscribe/', active: '', body });
}

// ---------- film ----------
// The 37-second film of the site. The MP4, its poster and the 1200x630 sharing card live in assets/film/;
// the homepage card image is assets/projects/portfolio-film.webp. Chapter times are when each chapter's title is on
// screen, rounded to the nearest second.
function filmPage() {
  const page = `${site.url}/film/`;
  const media = `${site.url}/assets/film/mohdshayan-film`;
  const description = 'A 37-second film of mohdshayan.com, made from screenshots of the live site: About, Ventures, Impact, Recognition, Research, Work and Writing, then the dark theme with one click.';
  const chapters = [
    [0, 'The gilt full stop lands, then the name, with three roles above it: Product Engineer, AI Entrepreneur, Philanthropist.'],
    [3, 'The homepage rises from the paper, mounted like a print.'],
    [8, 'It settles into the frame, beside an index of seven chapters.'],
    [12, '<span class="text-ink font-[550]">About:</span> engineer at heart. The bio and the AI, FRSA and FRGS ledger.'],
    [15, '<span class="text-ink font-[550]">Ventures:</span> entrepreneur by drive. SocialSure Private Limited.'],
    [18, '<span class="text-ink font-[550]">Impact:</span> philanthropist by conviction. Giving back to children in need.'],
    [21, '<span class="text-ink font-[550]">Recognition:</span> fellowships of the Royal Society of Arts and the Royal Geographical Society.'],
    [24, '<span class="text-ink font-[550]">Research:</span> the ACL 2026 Student Research Workshop paper on the CYK algorithm.'],
    [27, '<span class="text-ink font-[550]">Work:</span> the featured projects.'],
    [30, '<span class="text-ink font-[550]">Writing:</span> the blog, newest post first.'],
    [34, 'One click on the theme toggle turns the page dark, and all seven chapters in the index light up.'],
    [35, 'The name and its three roles return above the index, and the address mohdshayan.com appears below.'],
  ];
  const rows = chapters.map(([s, text]) => `                        <li class="grid grid-cols-[3.5rem_1fr] gap-4 py-3 border-b border-hairline">
                            <time datetime="PT${s}S" class="meta pt-0.5">0:${String(s).padStart(2, '0')}</time>
                            <p class="text-body text-[0.9375rem] leading-relaxed">${text}</p>
                        </li>`).join('\n');
  const body = `${pageHead('Portfolio Film', 'A 37-second film of this site, made from screenshots of the live pages: its seven chapters, then the dark theme with one click.')}
        <section class="pb-24">
            <div class="wrap">
                <figure class="film-player">
                    <div>
                        <div class="print-mat">
                            <video controls playsinline preload="metadata" width="1920" height="1080" poster="/assets/film/mohdshayan-film-poster.jpg" class="w-full aspect-video bg-panel" aria-label="Portfolio Film">
                                <source src="/assets/film/mohdshayan-film.mp4" type="video/mp4">
                            </video>
                        </div>
                    </div>
                    <figcaption class="meta mt-4">37&nbsp;seconds, 1920&nbsp;×&nbsp;1080 at 60&nbsp;fps, with music and sound effects and no&nbsp;narration. It shows the previous design of this site.</figcaption>
                </figure>
                <div class="max-w-2xl mt-14">
                    <h2 class="h3">In the film</h2>
                    <ol class="mt-4 border-t border-hairline">
${rows}
                    </ol>
                    <p class="links mt-10"><a href="/#projects" class="link">Back to the work</a></p>
                </div>
            </div>
        </section>`;
  return shell({ title: 'Portfolio Film | Mohd Shayan', description, path: '/film/', active: '', body, image: `${media}-og.jpg`,
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebPage', '@id': `${page}#page`, url: page, name: 'Portfolio Film', description, isPartOf: { '@id': `${site.url}/#website` },
        about: { '@id': `${site.url}/#person` }, mainEntity: { '@id': `${page}#video` }, primaryImageOfPage: `${media}-poster.jpg`, inLanguage: 'en' },
      { '@type': 'VideoObject', '@id': `${page}#video`, name: 'Portfolio Film: mohdshayan.com in 37 seconds', description,
        thumbnailUrl: [`${media}-poster.jpg`, `${media}-og.jpg`], contentUrl: `${media}.mp4`, uploadDate: '2026-10-12T17:33:35+05:30',
        duration: 'PT37.5S', encodingFormat: 'video/mp4', author: ORIGIN, publisher: ORIGIN, inLanguage: 'en' },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: 'Portfolio Film', item: page } ] },
    ] } });
}

// ---------- free tools ----------
// Registry: content/tools.json. Each tool lives at /tools/<slug>/, with its UI in content/tools/<slug>.html
// and its script in /assets/tools/<slug>.js.
const toolsData = JSON.parse(readFileSync('content/tools.json', 'utf8'));
const TOOLS = toolsData.tools;
const toolHref = t => `/tools/${t.slug}/`;
const toolCanonical = t => `${site.url}/tools/${t.slug}/`;
const stripTags = h => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const ORIGIN = { '@type': 'Person', '@id': `${site.url}/#person`, name: site.author, url: site.url };

function toolRow(t) {
  return `                    <li>
                        <a href="${toolHref(t)}" class="tool-row grid md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] gap-x-8 gap-y-1 items-baseline">
                            <span class="card-title text-lg"><span class="sweep-target">${esc(t.name)}</span></span>
                            <span class="text-body">${esc(t.summary)}</span>
                        </a>
                    </li>`;
}

function toolsIndex() {
  const groups = toolsData.categories.map(c => [c, TOOLS.filter(t => t.category === c)]).filter(([, list]) => list.length);
  const body = `${pageHead('Free tools', 'Small, fast utilities, free for anyone. Each one runs entirely in your browser, so what you enter stays on your device. There is no sign-up, no watermark and no limit, and the <a href="https://github.com/shayanmohd/mohdshayan" target="_blank" rel="noopener noreferrer" class="link">code is on GitHub</a>.')}
        <section class="pb-24">
            <div class="wrap">
${groups.map(([c, list]) => `                <h2 class="h3 mt-14">${esc(c)}</h2>
                <ul class="ruled-list border-t border-hairline mt-4">
${list.map(toolRow).join('\n')}
                </ul>`).join('\n')}
                <div class="mt-20 pt-10 border-t border-hairline flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <h2 class="h3">Missing a tool you need?</h2>
                        <p class="text-body mt-2 max-w-xl">Suggest one. The most useful ideas get built and added here, free for everyone.</p>
                    </div>
                    <a href="mailto:contact@mohdshayan.com?subject=Tool%20suggestion" class="btn-ink shrink-0">Suggest a tool</a>
                </div>
            </div>
        </section>`;
  return shell({ title: 'Free Online Tools | Mohd Shayan', description: `${TOOLS.length} free, private tools by Mohd Shayan that run in your browser: finance calculators, writing helpers, everyday utilities and developer tools. Nothing you enter leaves your device.`, path: '/tools/', active: '/tools/', body,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${site.url}/tools/#page`, url: `${site.url}/tools/`, name: 'Free tools', about: { '@id': `${site.url}/#person` }, inLanguage: 'en',
      hasPart: TOOLS.map(t => ({ '@type': 'WebApplication', name: t.name, url: toolCanonical(t), applicationCategory: t.appCategory, operatingSystem: 'Any', isAccessibleForFree: true })) } });
}

function relatedTools(t) {
  const others = TOOLS.filter(o => o.slug !== t.slug);
  const picks = [...others.filter(o => o.category === t.category), ...others.filter(o => o.category !== t.category)].slice(0, 4);
  return picks.map(o => `                    <a href="${toolHref(o)}">
                        <h3 class="card-title"><span class="sweep-target">${esc(o.name)}</span></h3>
                        <p>${esc(o.summary)}</p>
                    </a>`).join('\n');
}

function toolPage(t) {
  const ui = readFileSync(`content/tools/${t.slug}.html`, 'utf8').trimEnd();
  const canonical = toolCanonical(t);
  const body = `        <section class="page-head pb-8 md:pb-10">
            <div class="wrap">
                <p class="crumbs"><a href="/tools/">Free tools</a><span aria-hidden="true">/</span><span>${esc(t.category)}</span></p>
                <h1 class="h2 mt-4 max-w-4xl balance">${t.h1}</h1>
                <p class="lead mt-6 max-w-3xl">${t.lead}</p>
            </div>
        </section>
${ui}
        <section class="py-16 md:py-20">
            <div class="wrap">
                <hr class="section-rule">
                <div class="grid lg:grid-cols-[1fr_2fr] gap-8 lg:gap-14 mt-10">
                    <div>
                        <h2 class="h3">Questions</h2>
                        <p class="text-body text-[0.9375rem] leading-relaxed mt-3 max-w-xs">Built by <a href="${site.url}/" class="sweep-link text-ink">Mohd Shayan</a>. Found a problem or have an idea? <a href="mailto:contact@mohdshayan.com?subject=${encodeURIComponent(t.name)}" class="sweep-link text-ink">Send a note</a>.</p>
                    </div>
                    <div>
${t.faq.map((f, i) => `                        <details class="faq"${i === 0 ? ' open' : ''}>
                            <summary>${f.q}${icon('caret-down')}</summary>
                            <div class="faq-body"><p>${f.a}</p></div>
                        </details>`).join('\n')}
                    </div>
                </div>
            </div>
        </section>
        <section class="pb-24">
            <div class="wrap">
                <div class="flex flex-wrap items-end justify-between gap-4">
                    <h2 class="h3">More free tools</h2>
                    <p class="links"><a href="/tools/" class="link">All tools</a></p>
                </div>
                <div class="tool-cols mt-6">
${relatedTools(t)}
                </div>
            </div>
        </section>`;
  return shell({ title: t.title, description: t.description, path: `/tools/${t.slug}/`, active: '/tools/', body, scripts: [`/assets/tools/${t.slug}.js`],
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebApplication', '@id': `${canonical}#app`, name: t.name, url: canonical, description: t.description, applicationCategory: t.appCategory, operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, author: ORIGIN, publisher: ORIGIN, inLanguage: 'en' },
      { '@type': 'FAQPage', '@id': `${canonical}#faq`, mainEntity: t.faq.map(f => ({ '@type': 'Question', name: stripTags(f.q), acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${site.url}/tools/` },
        { '@type': 'ListItem', position: 3, name: t.name, item: canonical } ] },
    ] } });
}

// The homepage keeps its hand-written markup; only the region between the markers is regenerated.
function homepageTools(html) {
  const start = '<!-- tools:start -->', end = '<!-- tools:end -->';
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a < 0 || b < a) { console.warn('warning: index.html has no tools markers, so the homepage tools section was not refreshed'); return html; }
  const cells = TOOLS.filter(t => t.featured).map(t => `                <a href="${toolHref(t)}">
                    <h3 class="card-title"><span class="sweep-target">${esc(t.name)}</span></h3>
                    <p>${esc(t.summary)}</p>
                </a>`).join('\n');
  return `${html.slice(0, a + start.length)}
            <div class="tool-cols">
${cells}
            </div>
            ${html.slice(b)}`;
}

// ---------- sitemap (regenerated every build so published posts are always listed) ----------
function sitemap() {
  const live = posts.filter(p => !p.draft);
  const newest = live.length ? live[0].date : '';
  const url = (loc, { lastmod = '', changefreq, priority, extra = '' }) => `  <url>
    <loc>${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${extra}
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[
    url(`${site.url}/`, { changefreq: 'weekly', priority: '1.0', extra: `\n    <xhtml:link rel="alternate" hreflang="en" href="${site.url}/"/>` }),
    url(`${site.url}/llms.txt`, { changefreq: 'monthly', priority: '0.5' }),
    url(`${site.url}/blog/`, { lastmod: newest, changefreq: 'weekly', priority: '0.8' }),
    ...live.map(p => url(p.url, { lastmod: p.date, changefreq: 'monthly', priority: '0.7' })),
    url(`${site.url}/philanthropy/`, { changefreq: 'monthly', priority: '0.7' }),
    url(`${site.url}/film/`, { changefreq: 'yearly', priority: '0.6' }),
    url(`${site.url}/subscribe/`, { changefreq: 'yearly', priority: '0.4' }),
    url(`${site.url}/tools/`, { changefreq: 'monthly', priority: '0.8' }),
    ...TOOLS.map(t => url(toolCanonical(t), { changefreq: 'monthly', priority: '0.7' })),
  ].join('\n')}
</urlset>
`;
}

// ---------- write ----------
const out = (p, s) => { if (p.includes('/')) mkdirSync(p.replace(/\/[^/]*$/, ''), { recursive: true }); writeFileSync(p, s); console.log('  wrote', p); };
out('blog/index.html', blogIndex());
for (const p of posts) out(`blog/${p.slug}/index.html`, postPage(p));
out('feed.xml', feed());
out('subscribe/index.html', subscribePage());
out('philanthropy/index.html', galleryPage());
out('demo/index.html', demoPage());
out('film/index.html', filmPage());
out('tools/index.html', toolsIndex());
for (const t of TOOLS) out(`tools/${t.slug}/index.html`, toolPage(t));
// The three newest published posts, as cards between the homepage's blog markers.
function homepageBlog(html) {
  const start = '<!-- blog:start -->', end = '<!-- blog:end -->';
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a < 0 || b < a) { console.warn('warning: index.html has no blog markers, so the homepage writing section was not refreshed'); return html; }
  const cells = posts.filter(p => !p.draft).slice(0, 3).map(p => `                <li><a href="/blog/${p.slug}/">
                    <p class="when">${longDate(p.date)}</p>
                    <div><h3 class="h3"><span class="sweep-target">${esc(p.title)}</span></h3><p>${esc(p.summary)}</p></div>
                </a></li>`).join('\n');
  return `${html.slice(0, a + start.length)}
            <ul class="post-rows">
${cells}
            </ul>
            ${html.slice(b)}`;
}

out('index.html', homepageBlog(homepageTools(readFileSync('index.html', 'utf8'))));
out('sitemap.xml', sitemap());
console.log(`pages: ${posts.length} post(s) (${posts.filter(p => p.draft).length} draft), drafts ${INCLUDE_DRAFTS ? 'included' : 'hidden'} from index/feed`);
