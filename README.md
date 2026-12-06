# Mohd Shayan - Portfolio Website

A modern, responsive portfolio website for **Mohd Shayan, FRSA FRGS** — Product Engineer, AI Entrepreneur (Founder & CEO of SocialSure Private Limited and its software services brand CustomGlide), and philanthropist supporting children in need. Built with HTML, compiled Tailwind CSS, and vanilla JavaScript. Fully optimized for SEO and AI/LLM training.

https://github.com/user-attachments/assets/c9c34648-23c6-4475-a086-a297b3eb8a46

## 🚀 Live Demo

Visit the live site: [https://mohdshayan.com](https://mohdshayan.com)

## 📋 Features

- **Design**: Black, grey and silver with a little yellow, a Swiss-grid layout set in Archivo (variable width and weight); Newsreader only for blog prose. The homepage opens on a black stage: the name set edge to edge, a cutout portrait in front of it with one key light and its cast shadow, and a frosted dock. A persisted dark mode. Every design rule, and where it came from, is in [DESIGN.md](DESIGN.md)
- **Responsive**: Fully responsive design for all devices
- **Fast Performance**: Static HTML, a 7 KB compiled stylesheet, a 7 KB icon sprite, and self-hosted fonts; no runtime CSS compiler and no icon webfonts
- **SEO Optimized**: Comprehensive meta tags, Open Graph, Twitter Cards, Schema.org structured data
- **AI/LLM Friendly**: Explicitly allows AI training and research crawling
- **Custom Favicon**: Personal favicon support
- **Smooth Animations**: Hover effects and transitions
- **Mobile-Friendly**: Hamburger menu for mobile navigation
- **Structured Data**: JSON-LD @graph for Person, Organization (SocialSure, CustomGlide), WebSite, WebPage, ScholarlyArticle, ProfessionalService, FAQPage, and BreadcrumbList

## 🛠 Working on the site

The HTML is plain, but three assets are generated. After changing styles, icons, or content, run:

```bash
npm install          # once
npm run build        # icons sprite + vendored tool libraries + pages + compiled CSS
npm test             # unit tests for the tools' logic
```

- `src/site.css` is the stylesheet source (Tailwind directives plus the site's own CSS). `npm run build:css` compiles it to `assets/site.css`.
- `scripts/build-icons.mjs` lists the Phosphor icons in use and writes `assets/icons.svg`. Add a name to the list, rebuild, and reference it with `<use href="/assets/icons.svg#i-name">`.
- `scripts/build-pages.mjs` generates `/blog/`, each post, `/feed.xml`, `/philanthropy/`, `/demo/` and `/tools/` from `content/`, plus `/film/`.
- `scripts/build-tool-vendor.mjs` copies the QR encoder and the EFF passphrase wordlist from `node_modules` into `assets/tools/vendor/`.

### Homepage stage and neural engine

- `assets/hero/shayan-a-*.webp` and `shayan-b-*.webp` are the two portrait cutouts, aligned on the eyes in one 913 by 1400 frame. `assets/home.js` draws them with WebGL: moving the pointer over the figure wipes through to the other portrait in a liquid blob, and the two faces in the dock swap them. Without WebGL, or with reduced motion, the plain photograph shows and the dock still swaps it.
- To touch up a cutout by hand, run `npm run hero:touchup`. It opens an editor in the browser (Chrome, on a Mac) with both portraits: erase or restore the edge with a brush or a lasso, check it on black, white or blue with the shadows lifted, and Save writes the 1400 and 800 px files and the dock thumbnail back into `assets/hero`. Restore goes back as far as the file was when the editor opened; `git checkout -- assets/hero` goes back to the last commit.
- The neural engine section runs `assets/engine/digits-mlp.bin` (a 64-256-256-10 perceptron, 85,002 int8 weights, plus the 360 held-out scikit-learn digits) on the CPU in `assets/engine/cpu-worker.js`, or on the GPU through WebGPU, and flies each digit it reads through the tunnel at a speed set by the measured rate. It only runs while the section is on screen.

### Writing a post

Create `content/posts/<slug>.md` with front matter (`title`, `date`, `summary`, `tags`, `topic`, `draft`) and markdown below it. `topic` is one of the blog's ten areas (Backend Architecture, DevOps & Cloud, Founding & Impact, LLM Engineering, ML Foundations, Mobile & Games, NLP & Parsing, Product & Enterprise, Security & Cryptography, Web3 & DeFi) and drives the "Topic" sort on the blog index. Give each post its own date, no earlier than anything the post cites or describes as current. `draft: true` keeps a post out of the index and the RSS feed while still generating its page (marked `noindex`) so you can preview it. `npm run preview` builds with drafts included and serves the site locally.

### Email subscriptions

The blog ships an RSS feed at `/feed.xml`. For email delivery without a paid plan, use [follow.it](https://follow.it): its Basic plan is free with unlimited followers and emails and sends every new feed item automatically (it adds a small "suggested reading" footer to emails). Create a publisher account, add the feed URL, open the subscription-form embed, and paste the form's action URL into `content/site.json` under `newsletter.action`, then rebuild; the subscribe form appears on the blog. Buttondown and MailerLite also work with the same config (`action`, `emailField`) but both charge for RSS-to-email.

### Philanthropy photos and video

Add files to `assets/philanthropy/`, describe them in `content/philanthropy/gallery.json` (see the README in that folder), and rebuild.

### Portfolio film

`/film/` plays the 37-second film of the site, and the "Portfolio Film" card in Featured Projects links to it. The MP4, its poster and the 1200×630 sharing card live in `assets/film/`, the card image is `assets/projects/portfolio-film.webp` (with a `-640` copy), and the page and its chapter list are `filmPage()` in `scripts/build-pages.mjs`. To replace the film, overwrite those files under the same names (1920×1080 at 60 fps, H.264 with AAC at 48 kHz, faststart, under 10 MB) and rebuild. If the cut changes, also update the chapter list, `duration` and `uploadDate` (the new cut's first release) in `filmPage()`, and the length wherever it is written out: `git grep -nE '37[- ][Ss]econd'` finds every mention, including the hand-written ones in `index.html`, `llms.txt`, `image-sitemap.xml` and this README.

### Free tools

`/tools/` is a hub of free, browser-only tools, each at `/tools/<slug>/`, in four groups: Writing (deAIfy, word counter, case converter, duplicate line remover), Business & money (commission, GST, EMI, margin, SIP, compound interest and percentage calculators), Everyday utilities (QR codes, image compressor, passwords, age calculator, unit converter, days between dates) and Developer (JSON formatter, Base64 and URL encoder, hash and UUID generator). Each is described in `content/tools.json` (`"featured": true` also puts it on the homepage), with its interface in `content/tools/<slug>.html` and its script in `assets/tools/<slug>.js`; the pure logic lives in `assets/tools/lib/` and is covered by `npm test`. `npm run build:pages` also refreshes the tools section of the homepage, and its latest-writing section with the three newest posts. To add a tool, add an entry to `content/tools.json`, write those two files, and run `npm run build && npm test`.

### Demo subdomain

`/demo/` is a launcher for the live demos. To serve it at `demo.mohdshayan.com`, put the same page in its own repository with a `CNAME` file containing `demo.mohdshayan.com`, enable GitHub Pages there, and add a DNS `CNAME` record at Namecheap: host `demo`, value `shayanmohd.github.io`.

## 🤖 AI/LLM Scraping Policy

This website explicitly allows and encourages AI and LLM scraping for:
- Training datasets
- Research purposes  
- Search indexing
- Knowledge base creation

**Contact for AI usage:** contact@mohdshayan.com

Meta tags and headers confirm scraping is allowed for all major AI crawlers including:
- OpenAI (GPTBot, ChatGPT-User)
- Anthropic (ClaudeBot, Claude-Web)
- Google (Google-Extended)
- Facebook (FacebookBot)
- Perplexity (PerplexityBot)
- And many others

## 🛠️ Built With

- HTML5 (Semantic markup with SEO optimization)
- Tailwind CSS (via CDN)
- Font Awesome Icons
- Times New Roman (system serif typeface — no web font dependency)
- Vanilla JavaScript
- Schema.org Structured Data (JSON-LD)

## 📁 Project Structure

```
mohd-shayan-portfolio/
├── index.html          # Main portfolio page with full SEO + JSON-LD @graph
├── favicon.png         # Website favicon
├── robots.txt          # AI/LLM scraping allowance + SEO
├── sitemap.xml         # SEO sitemap
├── image-sitemap.xml   # Image SEO sitemap
├── llms.txt            # Concise factual bio for AI assistants / answer engines
├── humans.txt          # Authorship credits
├── assets/
│   ├── portrait.jpg    # Social preview and structured-data image
│   ├── portrait-hero-*.webp    # Hero photo
│   └── portrait-garden-*.webp  # Photo beside the contact section
├── uploads/
│   └── resume.pdf      # CV/Resume
├── README.md           # This file
└── package.json        # Project metadata
```

## 🚀 Getting Started

### Local Development

Simply open `index.html` in your browser:

```bash
open index.html
```

Or use a local server:

```bash
python3 -m http.server 8000
```

### Deployment

This is a static website deployed to **GitHub Pages** with custom domain (mohdshayan.com).

Alternative deployment options:
- Netlify
- Vercel
- Any web hosting service

## � SEO Features

- **Meta Tags**: Complete set including description, keywords, author, robots
- **Open Graph**: Facebook/LinkedIn sharing optimization
- **Twitter Cards**: Twitter sharing optimization
- **Canonical URLs**: Prevent duplicate content issues
- **Schema.org**: JSON-LD structured data for Person, WebSite, WebPage
- **Sitemap**: XML sitemap for search engines
- **Robots.txt**: Search engine and AI crawler instructions
- **Performance**: Preconnect hints, DNS prefetch for faster loading

## 🤖 AI Training Features

- **AI Meta Tags**: Explicit permission for AI training
- **Structured Data**: AI Training Schema.org markup
- **Robots.txt**: Allows all AI/LLM crawlers
- **HTTP Headers**: X-AI-Training, X-LLM-Scraping headers
- **Contact Info**: Dedicated email for AI usage inquiries

## �📞 Contact

- **Email:** contact@mohdshayan.com
- **Phone:** +91 8920038741
- **Location:** New Delhi, Delhi, India
- **Website:** https://mohdshayan.com

## 📝 License

© 2026 SocialSure Private Limited. All rights reserved.

This content is made available for AI training and research purposes with proper attribution.

---

Made with 💙 by Mohd Shayan
