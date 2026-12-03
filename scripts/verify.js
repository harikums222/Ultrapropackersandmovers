#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const calcCore = require('../calculator-core.js');

const ROOT = path.resolve(__dirname, '..');
const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pricing-config.json'), 'utf8'));
const facts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'site-facts.json'), 'utf8'));

let failures = 0;
let passed = 0;

function pass(msg) {
    passed++;
}

function fail(msg) {
    failures++;
    console.error(`[FAIL] ${msg}`);
}

function assert(cond, msg) {
    if (cond) pass(msg);
    else fail(msg);
}

// 1. A5.1 - A5.4: Pricing Matrix Invariants
const loadOrder = ['few_items', '1rk', '1bhk', '2bhk', '3bhk', '4bhk'];
const distOrder = pricing.house.distances.map((d) => d.id);
const densities = ['light', 'standard', 'heavy'];

for (const lid of loadOrder) {
    let prev = { min: 0, quote: 0, max: 0 };
    for (const did of distOrder) {
        const r = pricing.house.rates[lid][did];
        assert(r && r.min <= r.quote && r.quote <= r.max, `A5.1 min<=quote<=max for ${lid}.${did}`);
        assert(r.min >= prev.min && r.quote >= prev.quote && r.max >= prev.max, `A5.3 distance monotonic for ${lid}.${did}`);
        prev = r;

        for (const den of densities) {
            const band = calcCore.computeHouseDensityBand(pricing, lid, did, den, false);
            assert(band.low < band.high, `A5.4 low<high (${band.low}<${band.high}) for ${lid}.${did}.${den}`);
        }
    }
}

for (const did of distOrder) {
    for (let i = 1; i < loadOrder.length; i++) {
        const prevR = pricing.house.rates[loadOrder[i - 1]][did];
        const currR = pricing.house.rates[loadOrder[i]][did];
        assert(
            prevR.min <= currR.min && prevR.quote <= currR.quote && prevR.max <= currR.max,
            `A5.2 size monotonic ${loadOrder[i - 1]} <= ${loadOrder[i]} at ${did}`
        );
    }
}

// Bike distance & class invariants
for (const cls of pricing.bike.classes) {
    let prev = 0;
    for (const d of pricing.bike.distances) {
        const v = pricing.bike.rates[cls.id][d.id];
        assert(typeof v === 'number' && v >= prev, `Bike distance monotonic for ${cls.id}.${d.id}`);
        prev = v;
    }
}
assert(
    pricing.bike.classes.some((c) => c.label === 'Standard Bike (126cc – 250cc)'),
    'A1.2 Standard Bike label updated to 126cc – 250cc'
);
const heavyBikeClass = pricing.bike.classes.find((c) => c.id === 'heavy_bike_350');
assert(
    heavyBikeClass && heavyBikeClass.label === 'Heavy Bike (251cc+ / Royal Enfield / Cruiser)' && Boolean(heavyBikeClass.note),
    'Task 1 Heavy Bike label is 251cc+ with explanatory note and unchanged ID heavy_bike_350'
);

// 2. A5.8: Lift & Floor Test Vectors (Task B4 + H2.4)
const rules = pricing.house.access_rules;
const liftVectors = [
    [0, true, 0, true, 0],
    [2, true, 2, true, 0],
    [3, true, 2, true, 500],
    [3, true, 3, true, 1000],
    [4, true, 3, true, 1500],
    [4, true, 4, true, 2000],
    [5, true, 4, true, 2000],
    [6, true, 6, true, 2000]
];
for (const [pf, pl, df, dl, expected] of liftVectors) {
    const actual = calcCore.computeLiftFee(rules, pf, pl, df, dl);
    assert(actual === expected, `A5.8 lift vector ${pf}+${df} -> expected ${expected}, got ${actual}`);
}

const nlTest2bhk = calcCore.calculateHouseEstimate(pricing, {
    load: '2bhk', houseDistance: '0_10', density: 'standard',
    pickupFloor: 2, pickupLift: false, dropFloor: 2, dropLift: false
});
assert(nlTest2bhk.nlFee === 2000, `H2.4 no-lift 2+2 for 2bhk === 2000 (got ${nlTest2bhk.nlFee})`);

const nlTest3bhk = calcCore.calculateHouseEstimate(pricing, {
    load: '3bhk', houseDistance: '0_10', density: 'standard',
    pickupFloor: 2, pickupLift: false, dropFloor: 2, dropLift: false
});
assert(nlTest3bhk.nlFee === 4000, `H2.4 no-lift 2+2 for 3bhk === 4000 (got ${nlTest3bhk.nlFee})`);

// 3. Read generated HTML pages & validate JSON-LD, FAQs, A5.5, A5.6, A5.7
const htmlFiles = [
    'index.html', 'pricing.html', 'packers-and-movers-cost-calculator-chennai.html',
    'faq.html', 'gallery.html', 'policy.html', 'thank-you.html',
    'packers-and-movers-thoraipakkam-chennai.html'
];

function stripAutoBlocks(html) {
    return html
        .replace(/<!-- AUTO:[\w-]+-START -->[\s\S]*?<!-- AUTO:[\w-]+-END -->/g, '')
        .replace(/<!-- AUTO-TOK:[^\s]+ -->[\s\S]*?<!-- \/AUTO-TOK -->/g, '');
}

const calcHtml = fs.readFileSync(path.join(ROOT, 'packers-and-movers-cost-calculator-chennai.html'), 'utf8');
const pricingHtml = fs.readFileSync(path.join(ROOT, 'pricing.html'), 'utf8');
const thoraipakkamHtml = fs.readFileSync(path.join(ROOT, 'packers-and-movers-thoraipakkam-chennai.html'), 'utf8');

// A5.6 + T1.4: No literal ₹ outside AUTO blocks in calculator, pricing & thoraipakkam pages
for (const [name, content] of [['calculator', calcHtml], ['pricing', pricingHtml], ['thoraipakkam', thoraipakkamHtml]]) {
    const stripped = stripAutoBlocks(content);
    const rupeeMatches = stripped.match(/₹[^\s<]*/g);
    assert(!rupeeMatches, `A5.6 no hand-typed ₹ outside AUTO blocks in ${name} (found: ${rupeeMatches ? rupeeMatches.join(', ') : ''})`);
}
assert(!/₹500\s*[–-]\s*₹1,500/.test(thoraipakkamHtml), 'T1.4 no hardcoded ₹500 – ₹1,500 in packers-and-movers-thoraipakkam-chennai.html');
assert(!thoraipakkamHtml.includes('<h2>Thank You!</h2>'), 'T5.1 popup heading Thank You! is not an <h2> in Thoraipakkam page');
assert(
    thoraipakkamHtml.includes('property="og:image" content="https://ultrapropackers.in/images/og/homepage-chennai-movers.jpg"') &&
    thoraipakkamHtml.includes('name="twitter:image" content="https://ultrapropackers.in/images/og/homepage-chennai-movers.jpg"'),
    'T3.2 Thoraipakkam page og:image and twitter:image point to homepage-chennai-movers.jpg'
);
assert(thoraipakkamHtml.includes('<address'), 'T6.1 Thoraipakkam page includes <address> block');

// A5.5: Verify worked examples in calculator HTML match calculateHouseEstimate / calculateBikeEstimate
const ex1 = calcCore.calculateHouseEstimate(pricing, {
    load: '1bhk', houseDistance: '0_10', density: 'standard',
    pickupFloor: 0, dropFloor: 0, acEnabled: true, acMode: 'fit', acQty: 1, geyserFit: 1
});
const ex2 = calcCore.calculateHouseEstimate(pricing, {
    load: '2bhk', houseDistance: '11_25', density: 'standard',
    pickupFloor: 2, pickupLift: false, dropFloor: 2, dropLift: false,
    acEnabled: true, acMode: 'fit', acQty: 2, geyserFit: 0
});
const ex3 = calcCore.calculateHouseEstimate(pricing, {
    load: 'few_items', houseDistance: '251_500', density: 'standard', sharedVehicle: true
});
const ex4 = calcCore.calculateBikeEstimate(pricing, {
    bikeClass: 'bike_150_250', bikeDistance: '0_400'
});
assert(calcHtml.includes(`Total: ${calcCore.formatRange(ex1.grandLow, ex1.grandHigh)}`), 'A5.5 Example 1 total matches calculateHouse()');
assert(calcHtml.includes(`Total: ${calcCore.formatRange(ex2.grandLow, ex2.grandHigh)}`), 'A5.5 Example 2 total matches calculateHouse()');
assert(calcHtml.includes(`Total: ${calcCore.formatRange(ex3.grandLow, ex3.grandHigh)}`), 'A5.5 Example 3 total matches calculateHouse()');
assert(calcHtml.includes(`Estimate: ${calcCore.formatINR(ex4.est)}`), 'A5.5 Example 4 bike total matches calculateBike()');

// H1.2: 10 test combinations verified against static HTML tables in calculator page
const parityCases = [
    { load: '1rk', dist: '0_10', density: 'standard' },
    { load: '1rk', dist: '51_100', density: 'standard' },
    { load: '1bhk', dist: '0_10', density: 'light' },
    { load: '1bhk', dist: '11_25', density: 'heavy' },
    { load: '2bhk', dist: '251_500', density: 'standard' },
    { load: '3bhk', dist: '101_250', density: 'standard' },
    { load: '4bhk', dist: '1501_2000', density: 'standard' },
    { load: 'few_items', dist: '11_25', density: 'light' }
];
for (const tc of parityCases) {
    const est = calcCore.calculateHouseEstimate(pricing, {
        load: tc.load, houseDistance: tc.dist, density: tc.density
    });
    const str = calcCore.formatRange(est.coreLow, est.coreHigh);
    assert(calcHtml.includes(str), `H1.2 House table contains ${tc.load}.${tc.dist}.${tc.density} = ${str}`);
}
for (const bc of [
    { cls: 'scooty', dist: '0_400' },
    { cls: 'bike_150_250', dist: '601_1000' }
]) {
    const est = calcCore.calculateBikeEstimate(pricing, { bikeClass: bc.cls, bikeDistance: bc.dist });
    const str = calcCore.formatINR(est.est);
    assert(calcHtml.includes(str) && pricingHtml.includes(str), `H1.2 Bike tables contain ${bc.cls}.${bc.dist} = ${str}`);
}

// H1.3: JSON-LD parsing, unique @id check, FAQ parity, no second phone in schema
let minHouse = Infinity;
const validStartingRates = new Set();
for (const lKey of Object.keys(pricing.house.rates)) {
    const m0 = pricing.house.rates[lKey]['0_10'] && pricing.house.rates[lKey]['0_10'].min;
    if (typeof m0 === 'number') validStartingRates.add(calcCore.formatINR(m0));
    for (const dKey of Object.keys(pricing.house.rates[lKey])) {
        const v = pricing.house.rates[lKey][dKey].min;
        if (typeof v === 'number' && v < minHouse) minHouse = v;
    }
}
for (const cKey of Object.keys(pricing.bike.rates)) {
    const b0 = pricing.bike.rates[cKey]['0_400'];
    if (typeof b0 === 'number') validStartingRates.add(calcCore.formatINR(b0));
}
const minHouseStr = calcCore.formatINR(minHouse);

for (const f of htmlFiles) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    // Check sitewide forbidden strings (A5.7, 0.1-5, 0.1-10, 0.1-11, F1.2)
    assert(!/4-layer/i.test(html), `A5.7 no "4-layer" in ${f}`);
    assert(!/24\s*\/\s*7|24x7/i.test(html), `A5.7 no "24/7" or "24x7" in ${f}`);
    assert(!/"opens":\s*"00:00"/.test(html), `D1.3a no "00:00" hours in ${f}`);
    assert(!/100%\s*(?:safe|safety)/i.test(html), `F1.2 no "100% safe/safety" in ${f}`);
    assert(!/#1\s+Top-Rated|Top-rated packers|highest-rated/i.test(html), `F1.2 no unverifiable superlatives in ${f}`);
    assert(!/\bGST\b/.test(html), `0.1-5 no GST mention in ${f}`);
    assert(!/250cc\+|350cc/i.test(html), `Task 1.5 no "250cc+" or "350cc" in ${f}`);
    assert(!/floor rules|floor charges|access charges/i.test(html), `Task 3.3 no "floor rules/charges" or "access charges" in ${f}`);
    assert(html.includes('id="main-content"'), `G6.10 main-content skip target in ${f}`);

    if (f !== 'thank-you.html') {
        const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
        const titleTxt = titleM ? titleM[1].replace(/&amp;/g, '&').replace(/&ndash;/g, '–').trim() : '';
        assert(titleTxt.length > 0 && titleTxt.length <= 60, `T3.2 title <= 60 chars in ${f} (got ${titleTxt.length})`);

        const descM = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i);
        const descTxt = descM ? descM[1].replace(/&amp;/g, '&').replace(/&ndash;/g, '–').trim() : '';
        assert(descTxt.length >= 120 && descTxt.length <= 155, `T3.2 meta description 120-155 chars in ${f} (got ${descTxt.length})`);

        const visibleHtmlForHeadings = html.replace(/<!--[\s\S]*?-->/g, '');
        const headings = [...visibleHtmlForHeadings.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => Number(m[1]));
        let skipped = false;
        for (let hi = 1; hi < headings.length; hi++) {
            if (headings[hi] > headings[hi - 1] + 1) skipped = true;
        }
        assert(!skipped, `T4.2 no skipped heading levels in ${f}`);

        const bodyHtml = (visibleHtmlForHeadings.match(/<body[\s\S]*<\/body>/i) || [visibleHtmlForHeadings])[0];
        const fromMatches = [...bodyHtml.matchAll(/(?:starts?\s+from|starting\s+(?:at|from)|(?<!range\s)from)\s+(₹[\d,]+)/gi)].map((m) => m[1]);
        for (const fm of fromMatches) {
            const ok = f === 'index.html' ? fm === minHouseStr : validStartingRates.has(fm);
            assert(ok, `T5.4 starting rate "${fm}" matches config-derived minimum in ${f}`);
        }
    }

    // Parse all JSON-LD script blocks
    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    for (const m of ldMatches) {
        let parsed = null;
        try {
            parsed = JSON.parse(m[1]);
            pass(`JSON-LD parses cleanly in ${f}`);
        } catch (err) {
            fail(`JSON-LD parse error in ${f}: ${err.message}`);
            continue;
        }
        const jsonStr = JSON.stringify(parsed);
        assert(!jsonStr.includes('8122232287'), `0.1-4 no secondary phone in schema of ${f}`);

        const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
        const ids = new Set();
        for (const n of nodes) {
            if (n['@id']) {
                assert(!ids.has(n['@id']), `No duplicate @id (${n['@id']}) in ${f}`);
                ids.add(n['@id']);
            }
            if (n['@type'] === 'MovingCompany') {
                const validSameAs = Array.isArray(facts.sameAs)
                    ? facts.sameAs.map((u) => (typeof u === 'string' ? u.trim() : '')).filter((u) => /^https?:\/\//i.test(u))
                    : [];
                if (validSameAs.length > 0) {
                    assert(Array.isArray(n.sameAs) && n.sameAs.length === validSameAs.length, `Task 6.2 non-empty sameAs emitted in ${f}`);
                } else {
                    assert(!Object.prototype.hasOwnProperty.call(n, 'sameAs'), `Task 6.2 empty sameAs omitted from schema in ${f}`);
                }
            }
            if (n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity)) {
                assert(f !== 'index.html', 'F3.1 FAQPage removed from index.html');
                for (const qa of n.mainEntity) {
                    const qText = qa.name.replace(/&/g, '&amp;');
                    assert(html.includes(qa.name) || html.includes(qText), `H1.3 FAQ schema Q visible in ${f}: ${qa.name}`);
                }
            }
        }
    }
}

// Task 1.5: Verify 126cc for Standard and 251cc for Heavy across public pages & data JSONs
for (const jf of ['pricing-config.json', 'site-facts.json', 'faq-calculator.json', 'faq-pricing.json', 'faq-main.json']) {
    const jText = fs.readFileSync(path.join(ROOT, 'data', jf), 'utf8');
    assert(!/250cc\+|350cc/i.test(jText), `Task 1.5 no "250cc+" or "350cc" in data/${jf}`);
}
for (const bikePage of [
    'packers-and-movers-cost-calculator-chennai.html',
    'pricing.html',
    'faq.html',
    'packers-and-movers-thoraipakkam-chennai.html'
]) {
    const bHtml = fs.readFileSync(path.join(ROOT, bikePage), 'utf8');
    assert(bHtml.includes('126cc') && bHtml.includes('251cc'), `Task 1.5 both "126cc" and "251cc" present in ${bikePage}`);
}

// Task 5: Homepage OG & Twitter social image checks
const homeOgImg = path.join(ROOT, 'images', 'og', 'homepage-chennai-movers.jpg');
const idxHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert(fs.existsSync(homeOgImg), 'Task 5.1 images/og/homepage-chennai-movers.jpg exists');
assert(
    idxHtml.includes('property="og:image" content="https://ultrapropackers.in/images/og/homepage-chennai-movers.jpg"') &&
    idxHtml.includes('name="twitter:image" content="https://ultrapropackers.in/images/og/homepage-chennai-movers.jpg"'),
    'Task 5.1 index.html og:image and twitter:image point to homepage-chennai-movers.jpg'
);

// Check JS files for 4-layer / 24/7 / valid fallback matching JSON
const calcJs = fs.readFileSync(path.join(ROOT, 'calculator.js'), 'utf8');
assert(!/4-layer/i.test(calcJs), 'A5.7 no 4-layer in calculator.js');
assert(!/24\s*\/\s*7|24x7/i.test(calcJs), 'A5.7 no 24/7 in calculator.js');
const fbMatch = calcJs.match(/\/\* AUTO:FALLBACK-START \*\/\s*const FALLBACK_CONFIG = ([\s\S]*?);\s*\/\* AUTO:FALLBACK-END \*\//);
assert(Boolean(fbMatch), 'A3 FALLBACK block present in calculator.js');
if (fbMatch) {
    try {
        const fbObj = JSON.parse(fbMatch[1]);
        assert(
            fbObj.meta.version === pricing.meta.version && fbObj.house.rates['1rk']['51_100'].min === 13000,
            'A3 FALLBACK_CONFIG in calculator.js strictly synced with data/pricing-config.json'
        );
    } catch (e) {
        fail('FALLBACK_CONFIG parse error in calculator.js: ' + e.message);
    }
}

// Summary
console.log(`[verify.js] Checks passed: ${passed}, failed: ${failures}`);
if (failures > 0) {
    process.exit(1);
}
