/** Tailwind config for mohdshayan.com. Compile with `npm run build:css`.
 *  Black, cool greys and silver, with one yellow (--signal in src/site.css) used sparingly; the old gold
 *  names resolve to ink so older markup stays legible. */
module.exports = {
  content: ['./index.html', './blog/**/*.html', './philanthropy/**/*.html', './demo/**/*.html', './subscribe/**/*.html', './film/**/*.html', './tools/**/*.html', './assets/tools/*.js', './assets/home.js', './404.html'],
  theme: {
    extend: {
      colors: {
        paper:   'var(--paper)',
        cream:   'var(--panel)',
        panel:   'var(--panel)',
        card:    'var(--paper)',
        dark:    'var(--dark)',
        'dark-2':'#111111',
        'dark-3':'var(--dark-3)',
        ink:     'var(--ink)',
        body:    'var(--body)',
        muted:   'var(--muted)',
        faint:   'var(--faint)',
        ondark:  '#dde1e5',
        'ondark-soft': 'rgba(221,225,229,0.66)',
        hairline: 'var(--rule)',
        'hairline-soft': 'var(--hairline-soft)',
        'hairline-strong': 'var(--rule-strong)',
        rule: 'var(--rule)',
        'gold-deep':   'var(--ink)',
        gold:          'var(--ink)',
        'gold-bright': '#ffffff',
        chipwash: 'var(--panel)',
      },
      fontFamily: {
        display: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans:    ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        text:    ['var(--font-text)', 'Georgia', 'serif'],
        mono:    ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      maxWidth: { content: '90rem' },
    },
  },
  corePlugins: { preflight: true },
}
