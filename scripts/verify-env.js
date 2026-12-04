#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const envArg = process.argv.find((a) => a.startsWith('--env='));
const TARGET_ENV = envArg ? envArg.split('=')[1].trim().toLowerCase() : 'production';

if (!['production', 'staging'].includes(TARGET_ENV)) {
    console.error(`Invalid --env="${TARGET_ENV}". Use --env=production or --env=staging.`);
    process.exit(1);
}

const PUBLIC_PAGES = [
    'index.html',
    'pricing.html',
    'packers-and-movers-cost-calculator-chennai.html',
    'gallery.html',
    'faq.html',
    'policy.html',
    'packers-and-movers-thoraipakkam-chennai.html'
];
const NOINDEX_ONLY_PAGES = ['thank-you.html'];

let passed = 0;
let failed = 0;

function assert(cond, msg) {
    if (cond) passed++;
    else {
        failed++;
        console.error(`[FAIL] ${msg}`);
    }
}

function getRobotsMetaContent(html) {
    const m = html.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/i);
    return m ? m[1].trim().toLowerCase() : null;
}

const headersText = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
const sitemapText = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const netlifyTomlText = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');

// T2: Verify 404.html exists, dev-file block rules exist in netlify.toml, and no public page references blocked paths
assert(fs.existsSync(path.join(ROOT, '404.html')), 'T2.1 404.html exists');
const requiredBlockedPaths = [
    '/scripts/*', '/partials/*', '/schema/*', '/node_modules/*',
    '/README.md', '/CHANGELOG.md', '/package.json', '/package-lock.json', '/netlify.toml',
    '/data/site-facts.json', '/data/faq-calculator.json', '/data/faq-pricing.json',
    '/data/faq-main.json', '/data/faq-thoraipakkam.json'
];
for (const bp of requiredBlockedPaths) {
    const escaped = bp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\[\\[redirects\\]\\][\\s\\S]*?from\\s*=\\s*"${escaped}"[\\s\\S]*?status\\s*=\\s*404[\\s\\S]*?force\\s*=\\s*true`, 'm');
    assert(re.test(netlifyTomlText), `T2.2 netlify.toml blocks ${bp} with 404 force=true`);
}
assert(
    /\[\[redirects\]\][\s\S]*?from\s*=\s*"\/\*"[\s\S]*?to\s*=\s*"\/404\.html"[\s\S]*?status\s*=\s*404/m.test(netlifyTomlText) &&
    !/\[\[redirects\]\]\s*\r?\n\s*from\s*=\s*"\/\*"[\s\S]*?force\s*=\s*true/m.test(netlifyTomlText),
    'T2.2 netlify.toml has non-forced /* -> /404.html (404) catch-all for missing pages'
);
for (const file of PUBLIC_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const badRefs = [
        'scripts/', 'partials/', 'schema/', 'node_modules/',
        'README.md', 'CHANGELOG.md', 'package.json', 'netlify.toml',
        'data/site-facts.json', 'data/faq-'
    ].filter((p) => html.includes(p));
    assert(badRefs.length === 0, `T2.2 ${file} does not reference blocked paths (found: ${badRefs.join(', ')})`);
}

if (TARGET_ENV === 'production') {
    for (const file of PUBLIC_PAGES) {
        const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
        const robots = getRobotsMetaContent(html);
        assert(!/noindex/i.test(html), `PROD: ${file} must not contain "noindex" anywhere`);
        assert(robots === 'index, follow', `PROD: ${file} robots meta must be "index, follow" (got "${robots}")`);
    }
    for (const file of NOINDEX_ONLY_PAGES) {
        const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
        const robots = getRobotsMetaContent(html);
        assert(robots === 'noindex, nofollow', `PROD: ${file} robots meta must be "noindex, nofollow" (got "${robots}")`);
    }

    const hasGlobalNoindex = /(?:^|\r?\n)\/\*\s*\r?\n\s*X-Robots-Tag:\s*[^\r\n]*noindex/i.test(headersText);
    assert(!hasGlobalNoindex, 'PROD: _headers must NOT contain a global /* X-Robots-Tag: noindex rule');

    const requiredSitemapUrls = [
        'https://ultrapropackers.in/',
        'https://ultrapropackers.in/packers-and-movers-cost-calculator-chennai.html',
        'https://ultrapropackers.in/pricing.html',
        'https://ultrapropackers.in/faq.html'
    ];
    for (const url of requiredSitemapUrls) {
        assert(sitemapText.includes(`<loc>${url}</loc>`), `PROD: sitemap.xml includes ${url}`);
    }
} else {
    for (const file of [...PUBLIC_PAGES, ...NOINDEX_ONLY_PAGES]) {
        const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
        const robots = getRobotsMetaContent(html);
        assert(robots === 'noindex, nofollow', `STAGING: ${file} robots meta must be "noindex, nofollow" (got "${robots}")`);
    }
    const hasGlobalNoindex = /(?:^|\r?\n)\/\*\s*\r?\n\s*X-Robots-Tag:\s*[^\r\n]*noindex/i.test(headersText);
    assert(hasGlobalNoindex, 'STAGING: _headers must include global /* X-Robots-Tag: noindex, nofollow rule');
}

console.log(`[verify-env.js (${TARGET_ENV})] Checks passed: ${passed}, failed: ${failed}`);
if (failed > 0) process.exit(1);
