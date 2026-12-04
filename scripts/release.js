#!/usr/bin/env node
'use strict';

const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

function runScript(scriptRelPath, args = []) {
    execFileSync(process.execPath, [path.join(ROOT, scriptRelPath), ...args], {
        cwd: ROOT,
        stdio: 'inherit'
    });
}

runScript('scripts/build-gallery.js');
runScript('scripts/build.js', ['--env=production']);
runScript('scripts/verify.js');
runScript('scripts/test-calc-ui.js');
runScript('scripts/verify-env.js', ['--env=production']);

const uploadFiles = [
    '_headers',
    '404.html',
    'netlify.toml',
    'package.json',
    'sitemap.xml',
    'index.html',
    'pricing.html',
    'packers-and-movers-cost-calculator-chennai.html',
    'faq.html',
    'gallery.html',
    'policy.html',
    'thank-you.html',
    'packers-and-movers-thoraipakkam-chennai.html',
    'calculator.js',
    'calculator-core.js',
    'calculator.css',
    'style.css',
    'app.js',
    'data/pricing-config.json',
    'data/site-facts.json',
    'data/faq-calculator.json',
    'data/faq-pricing.json',
    'data/faq-main.json',
    'data/faq-thoraipakkam.json',
    'schema/organization.json',
    'partials/header.html',
    'images/hero_visual_india.webp',
    'images/logo/Company_logo_88.webp',
    'images/og/homepage-chennai-movers.jpg',
    'images/og/cost-calculator-chennai.jpg',
    'scripts/build.js',
    'scripts/verify.js',
    'scripts/test-calc-ui.js',
    'scripts/verify-env.js',
    'scripts/release.js',
    'README.md',
    'CHANGELOG.md'
];

console.log('\n========================================');
console.log('READY TO UPLOAD (Production Build Verified)');
console.log('========================================');
console.log('Upload these generated / updated files to GitHub / hosting:');
for (const file of uploadFiles) {
    console.log(`  - ${file}`);
}
