#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const calcCore = require('../calculator-core.js');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SCHEMA_DIR = path.join(ROOT, 'schema');
const PARTIALS_DIR = path.join(ROOT, 'partials');

// Parse CLI --env=staging|production (defaults to staging for safety per G1)
const envArg = process.argv.find((a) => a.startsWith('--env='));
const BUILD_ENV = envArg ? envArg.split('=')[1].trim().toLowerCase() : 'staging';
if (!['staging', 'production'].includes(BUILD_ENV)) {
    console.error(`Invalid --env value "${BUILD_ENV}". Use --env=staging or --env=production.`);
    process.exit(1);
}

const pricing = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'pricing-config.json'), 'utf8'));
const facts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'site-facts.json'), 'utf8'));
const faqCalc = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'faq-calculator.json'), 'utf8'));
const faqPricing = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'faq-pricing.json'), 'utf8'));
const faqMain = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'faq-main.json'), 'utf8'));
const faqThoraipakkam = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'faq-thoraipakkam.json'), 'utf8'));
const schemaTemplates = JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, 'organization.json'), 'utf8'));
const headerTemplate = fs.readFileSync(path.join(PARTIALS_DIR, 'header.html'), 'utf8').trim();

const MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatIsoDate(iso, shortMonth) {
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!y || !m || !d) return iso;
    const monthName = shortMonth ? MONTHS_SHORT[m - 1] : MONTHS_LONG[m - 1];
    return `${d} ${monthName} ${y}`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getPriceRangeString() {
    let minAll = Infinity;
    let maxAll = 0;
    for (const loadKey of Object.keys(pricing.house.rates)) {
        for (const distKey of Object.keys(pricing.house.rates[loadKey])) {
            const r = pricing.house.rates[loadKey][distKey];
            if (r.min < minAll) minAll = r.min;
            if (r.max > maxAll) maxAll = r.max;
        }
    }
    for (const clsKey of Object.keys(pricing.bike.rates)) {
        for (const distKey of Object.keys(pricing.bike.rates[clsKey])) {
            const val = pricing.bike.rates[clsKey][distKey];
            if (val < minAll) minAll = val;
            if (val > maxAll) maxAll = val;
        }
    }
    return calcCore.formatRange(minAll, maxAll);
}

function resolveToken(key) {
    const parts = key.split(':');
    const rules = pricing.house.access_rules;

    if (parts[0] === 'std' || parts[0] === 'light' || parts[0] === 'heavy') {
        const res = calcCore.calculateHouseEstimate(pricing, {
            load: parts[1],
            houseDistance: parts[2],
            density: parts[0],
            pickupFloor: 0,
            dropFloor: 0
        });
        return calcCore.formatRange(res.coreLow, res.coreHigh);
    }
    if (parts[0] === 'shared') {
        const res = calcCore.calculateHouseEstimate(pricing, {
            load: parts[1],
            houseDistance: parts[2],
            density: parts[3] || 'standard',
            sharedVehicle: true,
            pickupFloor: 0,
            dropFloor: 0
        });
        return calcCore.formatRange(res.coreLow, res.coreHigh);
    }
    if (parts[0] === 'from' && parts[1] === 'house') {
        let minHouse = Infinity;
        for (const lKey of Object.keys(pricing.house.rates)) {
            for (const dKey of Object.keys(pricing.house.rates[lKey])) {
                const v = pricing.house.rates[lKey][dKey].min;
                if (typeof v === 'number' && v < minHouse) minHouse = v;
            }
        }
        return calcCore.formatINR(minHouse);
    }
    if (parts[0] === 'full') {
        const rate = pricing.house.rates[parts[1]][parts[2]];
        return calcCore.formatRange(rate.min, rate.max);
    }
    if (parts[0] === 'bike') {
        const res = calcCore.calculateBikeEstimate(pricing, {
            bikeClass: parts[1],
            bikeDistance: parts[2]
        });
        return calcCore.formatINR(res.est);
    }
    if (parts[0] === 'ac_dis') {
        if (parts[1] === 'extra') return calcCore.formatINR(pricing.addons.ac_dismantle_only.extra_unit_from_4th);
        return calcCore.formatINR(calcCore.computeAcDisFee(pricing.addons.ac_dismantle_only, Number(parts[1])));
    }
    if (parts[0] === 'ac_fit') {
        if (parts[1] === '2_each') return calcCore.formatINR(pricing.addons.ac_dismantle_fit.multi_unit_each);
        return calcCore.formatINR(calcCore.computeAcFitFee(pricing.addons.ac_dismantle_fit, Number(parts[1])));
    }
    if (parts[0] === 'geyser') {
        return calcCore.formatINR(pricing.addons.geyser_refit.unit_price);
    }

    const map = {
        'meta.version': pricing.meta.version,
        'meta.last_updated': pricing.meta.last_updated,
        'meta.last_updated_long': formatIsoDate(pricing.meta.last_updated, false),
        'meta.last_updated_short': formatIsoDate(pricing.meta.last_updated, true),
        'facts.rating': String(facts.rating),
        'facts.reviews': String(facts.reviews),
        'facts.moves': String(facts.moves),
        'facts.quotes_count': String(facts.quotes_count),
        'facts.msme': facts.msme,
        'facts.member_of': facts.member_of,
        'facts.member_of_full': facts.member_of_full,
        'facts.founder': facts.founder,
        'facts.founding_date': facts.founding_date,
        'facts.hours_display': facts.hours.display,
        'facts.packing_house': facts.packing.house,
        'facts.packing_bike': facts.packing.bike,
        'facts.phone_primary_display': facts.phone_primary_display,
        'facts.phone_secondary_display': facts.phone_secondary_display,
        'facts.priceRange': getPriceRangeString(),
        'access.lift_free': String(rules.lift_free_combined_floors),
        'access.lift_extra': calcCore.formatINR(rules.lift_extra_per_floor),
        'access.lift_max': calcCore.formatINR(rules.lift_max_fee),
        'access.nl_std': calcCore.formatINR(rules.no_lift_per_floor_standard),
        'access.nl_crew': calcCore.formatINR(rules.no_lift_extra_crew_fee),
        'access.nl_thresh': String(rules.no_lift_extra_crew_threshold_floors),
        'access.nl_large': calcCore.formatINR(rules.no_lift_per_floor_large),
        'access.big_furniture': calcCore.formatINR(rules.big_furniture_fee || 2000),
        'bike.class_std_label': pricing.bike.classes.find((c) => c.id === 'bike_150_250').label
    };
    if (Object.prototype.hasOwnProperty.call(map, key)) {
        return map[key];
    }
    throw new Error(`Unknown template token: {{${key}}}`);
}

function resolveTokens(str) {
    return str.replace(/\{\{([^}]+)\}\}/g, (_, key) => resolveToken(key.trim()));
}

// Update inline <!-- AUTO-TOK:key -->value<!-- /AUTO-TOK --> tokens anywhere in HTML
function updateAutoTokens(html) {
    return html.replace(/<!-- AUTO-TOK:([^\s]+) -->[\s\S]*?<!-- \/AUTO-TOK -->/g, (_, key) => {
        return `<!-- AUTO-TOK:${key} -->${escapeHtml(resolveToken(key))}<!-- /AUTO-TOK -->`;
    });
}

function replaceAutoBlock(content, blockName, newBody) {
    const startTag = `<!-- AUTO:${blockName}-START -->`;
    const endTag = `<!-- AUTO:${blockName}-END -->`;
    const startIdx = content.indexOf(startTag);
    const endIdx = content.indexOf(endTag);
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
        throw new Error(`Missing or malformed AUTO block "${blockName}"`);
    }
    return content.slice(0, startIdx + startTag.length) + '\n' + newBody + '\n' + content.slice(endIdx);
}

function replaceJsAutoBlock(content, blockName, newBody) {
    const startTag = `/* AUTO:${blockName}-START */`;
    const endTag = `/* AUTO:${blockName}-END */`;
    const startIdx = content.indexOf(startTag);
    const endIdx = content.indexOf(endTag);
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
        throw new Error(`Missing or malformed JS AUTO block "${blockName}"`);
    }
    return content.slice(0, startIdx + startTag.length) + '\n' + newBody + '\n    ' + content.slice(endIdx);
}

// Build shared Organization + WebSite JSON-LD objects cleanly
function buildOrganizationNode() {
    const t = JSON.parse(JSON.stringify(schemaTemplates['@organization_template']));
    t['@id'] = `${facts.domain}/#organization`;
    t.name = facts.brand_name;
    t.url = `${facts.domain}/`;
    t.logo = `${facts.domain}/images/logo/Company_logo.png`;
    t.image = `${facts.domain}/images/logo/Company_logo.png`;
    t.description = `MSME-registered (${facts.msme}) and ${facts.member_of}-member packers and movers headquartered in Okkiyam Thoraipakkam, OMR Chennai (600096), providing house shifting, bike transport, office relocation, and packing services with an in-house crew and written locked-in quotes.`;
    t.telephone = facts.phone_primary;
    t.email = facts.email;
    t.priceRange = getPriceRangeString();
    t.foundingDate = facts.founding_date;
    if (facts.has_map && !facts.has_map.includes('TODO_OWNER')) {
        t.hasMap = facts.has_map;
    } else {
        delete t.hasMap;
    }
    const validSameAs = Array.isArray(facts.sameAs)
        ? facts.sameAs.map((u) => (typeof u === 'string' ? u.trim() : '')).filter((u) => /^https?:\/\//i.test(u))
        : [];
    if (validSameAs.length > 0) {
        t.sameAs = validSameAs;
    } else {
        delete t.sameAs;
    }
    t.identifier[0].value = facts.msme;
    t.memberOf.name = facts.member_of_full;
    t.founder.name = facts.founder;
    t.address = {
        '@type': 'PostalAddress',
        streetAddress: facts.address.street,
        addressLocality: facts.address.locality,
        addressRegion: facts.address.region,
        postalCode: facts.address.postalCode,
        addressCountry: facts.address.country
    };
    t.openingHoursSpecification = [
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: facts.hours.days,
            opens: facts.hours.opens,
            closes: facts.hours.closes
        }
    ];
    t.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: String(facts.rating),
        reviewCount: String(facts.reviews),
        bestRating: '5',
        worstRating: '1'
    };
    return t;
}

function buildWebSiteNode() {
    return {
        '@type': 'WebSite',
        '@id': `${facts.domain}/#website`,
        name: facts.brand_name,
        url: `${facts.domain}/`,
        inLanguage: 'en-IN',
        publisher: { '@id': `${facts.domain}/#organization` }
    };
}

function buildLocalCityOfferCatalog() {
    const loadIds = ['1rk', '1bhk', '2bhk', '3bhk', '4bhk'];
    const distSlabs = [
        { id: '0_10', label: '0–10 km (Local Chennai)' },
        { id: '11_25', label: '11–25 km (Chennai City)' }
    ];
    const items = [];
    for (const lid of loadIds) {
        const loadObj = pricing.house.loads.find((l) => l.id === lid);
        for (const d of distSlabs) {
            const band = calcCore.computeHouseDensityBand(pricing, lid, d.id, 'standard', false);
            items.push({
                '@type': 'Offer',
                itemOffered: {
                    '@type': 'Service',
                    name: `${loadObj.label} Shifting – ${d.label}`,
                    serviceType: 'Home Relocation'
                },
                priceSpecification: {
                    '@type': 'PriceSpecification',
                    minPrice: String(band.low),
                    maxPrice: String(band.high),
                    priceCurrency: 'INR'
                }
            });
        }
    }
    return {
        '@type': 'Service',
        '@id': `${facts.domain}/#house-shifting-catalog`,
        name: 'Chennai House Shifting & Relocation Services',
        provider: { '@id': `${facts.domain}/#organization` },
        areaServed: 'Chennai, Tamil Nadu',
        hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Standard-Density Ground-Floor Chennai House Shifting Rates',
            itemListElement: items
        }
    };
}

function buildFaqSchemaNode(faqItems, pageUrl) {
    return {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: resolveTokens(item.q),
            acceptedAnswer: {
                '@type': 'Answer',
                text: resolveTokens(item.a)
            }
        }))
    };
}

function renderHeaderForPage(navKey) {
    let out = headerTemplate;
    if (navKey) {
        const attr = `data-nav="${navKey}"`;
        out = out.replace(new RegExp(`class="([^"]*)"\\s+${attr}`, 'g'), (_, cls) => {
            return `class="${cls} active" ${attr} aria-current="page"`;
        });
    }
    return out;
}

function renderRobotsMeta(isAlwaysNoindex) {
    const content = isAlwaysNoindex || BUILD_ENV === 'staging' ? 'noindex, nofollow' : 'index, follow';
    return `    <meta name="robots" content="${content}">`;
}

// ---------- CALCULATOR PAGE GENERATORS ----------
const DIST_SHORT_LABELS = {
    '0_10': '0–10 km<br><small>Local</small>',
    '11_25': '11–25 km<br><small>Chennai City</small>',
    '26_50': '26–50 km<br><small>Near City</small>',
    '51_100': '51–100 km<br><small>Intercity</small>',
    '101_250': '101–250 km<br><small>TN / Pondy</small>',
    '251_500': '251–500 km<br><small>Bangalore</small>',
    '501_1000': '501–1,000 km<br><small>Hyderabad</small>',
    '1001_1500': '1,001–1,500 km<br><small>Pune / Mumbai</small>',
    '1501_2000': '1,501–2,000+ km<br><small>Delhi / Pan-India</small>'
};

const DIST_TEXT_LABELS = {
    '0_10': '0–10 km (Local)',
    '11_25': '11–25 km (Chennai City)',
    '26_50': '26–50 km (Near City)',
    '51_100': '51–100 km (Intercity)',
    '101_250': '101–250 km (TN / Pondy)',
    '251_500': '251–500 km (Bangalore)',
    '501_1000': '501–1,000 km (Hyderabad)',
    '1001_1500': '1,001–1,500 km (Mumbai / Pune)',
    '1501_2000': '1,501–2,000+ km (Delhi / Pan-India)'
};

function renderCalcHeroCopy() {
    return `                    <p class="hero-mini-text">
                        Get an honest, transparent shifting estimate for Thoraipakkam, Chennai, Tamil Nadu, and intercity moves in 30 seconds. Rates are based directly on our past moves.
                    </p>
                    <p class="calc-trust-strip" aria-label="Verified credentials">
                        <span class="trust-seg">&#9733; ${facts.rating} on Google (${facts.reviews} reviews)</span> <span class="calc-trust-sep" aria-hidden="true">&middot;</span> <span class="trust-seg">${facts.moves}+ moves completed</span> <span class="calc-trust-sep" aria-hidden="true">&middot;</span> <span class="trust-seg">MSME registered</span> <span class="calc-trust-sep" aria-hidden="true">&middot;</span> <span class="trust-seg">${facts.member_of} member</span>
                    </p>
                    <p class="hero-updated-right">Updated ${resolveToken('meta.last_updated_long')}</p>`;
}

function renderCalcQuickAnswer() {
    const loads = ['1rk', '1bhk', '2bhk', '3bhk', '4bhk'];
    const rows = loads.map((lid) => {
        const lObj = pricing.house.loads.find((x) => x.id === lid);
        const rLocal = resolveToken(`std:${lid}:0_10`);
        const rCity = resolveToken(`std:${lid}:11_25`);
        return `                                <tr>
                                    <th scope="row">${escapeHtml(lObj.label)}</th>
                                    <td>${rLocal}</td>
                                    <td>${rCity}</td>
                                </tr>`;
    }).join('\n');

    return `                <h2 id="quick-answer">How much does house shifting cost in Chennai? (2026 rates)</h2>
                <p>
                    For a regular ground-floor home with direct gate access, local Chennai house shifting (0–10 km) typically costs ${resolveToken('std:1bhk:0_10')} for a 1 BHK, ${resolveToken('std:2bhk:0_10')} for a 2 BHK, and ${resolveToken('std:3bhk:0_10')} for a 3 BHK. Moving across Chennai (11–25 km) typically runs ${resolveToken('std:1bhk:11_25')} for 1 BHK and ${resolveToken('std:2bhk:11_25')} for 2 BHK.
                </p>
                <div class="calc-table-title">Standard Chennai house shifting rates for a regular home (ground floor, direct gate access)</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Standard Chennai house shifting rates for a regular home (ground floor, direct gate access)</caption>
                        <thead>
                            <tr>
                                <th scope="col">House Size</th>
                                <th scope="col">Local (0–10 km)</th>
                                <th scope="col">Chennai City (11–25 km)</th>
                            </tr>
                        </thead>
                        <tbody>
${rows}
                        </tbody>
                    </table>
                </div>
                <p>
                    These are typical Ultra Pro quotes for a regular home on the ground floor with direct gate access; floors, lift, extra items and add-ons change the total.
                </p>
                <p class="calc-table-source">Source: Ultra Pro quotes, last 6 months &middot; Updated ${resolveToken('meta.last_updated_long')}</p>`;
}

function renderCalcMethodology() {
    return `                <span class="section-badge">Complete Pricing Guide &middot; Updated ${resolveToken('meta.last_updated_long')}</span>
                <h2 id="methodology">How we calculated these rates</h2>
                <p>
                    These rates come from Ultra Pro’s actual written quotes issued in the last 6 months, averaged with a small buffer. About 9 in 10 recent quotes fell inside the range shown. Larger-than-expected inventories (many extra items) can quote 5–10% higher after our survey. Rates are reviewed about every 6 months. Last updated: ${resolveToken('meta.last_updated_long')}.
                </p>
                <p>
                    <strong>Based on ${facts.quotes_count}+ Ultra Pro quotes.</strong>
                    Need custom help or a multi-stop route? Compare with our <a href="pricing.html">full Chennai pricing guide</a> or check <a href="packers-and-movers-thoraipakkam-chennai.html">Thoraipakkam &amp; OMR movers</a>.
                </p>
                <p class="calc-byline">Rates maintained by the Ultra Pro team (founder: ${escapeHtml(facts.founder)}).</p>

                <h3 id="how-calculated">What does “100% Locked-In Quote” mean?</h3>
                <p>
                    The calculator shows the range our quotes normally fall in. After a quick video call or on-site survey we give a written quote, and once you confirm the booking we do not change it. If your home has a lot of extra items or access problems (for example a long walk to the truck, or a working lift that cannot take most items), the survey may price higher, and we tell you before you confirm.
                </p>`;
}

function renderHouseTypicalTable(includeFewItems) {
    const loads = includeFewItems ? pricing.house.loads : pricing.house.loads.filter((l) => l.id !== 'few_items');
    const dists = pricing.house.distances;
    const ths = dists.map((d) => `<th scope="col">${DIST_SHORT_LABELS[d.id] || escapeHtml(d.label)}</th>`).join('');
    const rows = loads.map((l) => {
        const tds = dists.map((d) => `<td>${resolveToken(`std:${l.id}:${d.id}`)}</td>`).join('');
        const label = l.id === 'few_items' ? 'Few Items Only' : escapeHtml(l.label);
        return `                            <tr><th scope="row">${label}</th>${tds}</tr>`;
    }).join('\n');

    return `<div class="calc-table-title">Table 1: Standard Home Shifting Rates by Size and Distance (Average Household Load, Ground-to-Ground)</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first pricing-table--wide">
                        <caption>Table 1: Standard Home Shifting Rates by House Size and Distance (Average Household Load, Ground-to-Ground)</caption>
                        <thead>
                            <tr><th scope="col">Load Size</th>${ths}</tr>
                        </thead>
                        <tbody>
${rows}
                        </tbody>
                    </table>
                </div>`;
}

function renderLoadGuideBox() {
    return `<div class="pricing-load-guide" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; margin:12px 0 16px; font-size:0.92rem; line-height:1.55;">
                    <strong>Quick Load Guide:</strong>
                    <ul style="margin:6px 0 0 18px; padding:0;">
                        <li><strong>Compact (Light Load):</strong> Bachelor / minimal items</li>
                        <li><strong>Regular / Standard Home:</strong> Normal family home</li>
                        <li><strong>Fully Furnished (Heavy Load):</strong> Extra items than standard home, heavy wood items</li>
                    </ul>
                </div>`;
}

function renderHouseDensityTable() {
    const rows = pricing.house.loads.map((l) => {
        const label = l.id === 'few_items' ? 'Few Items Only' : escapeHtml(l.label);
        return `                            <tr>
                                <th scope="row">${label}</th>
                                <td>${resolveToken(`light:${l.id}:0_10`)}</td>
                                <td>${resolveToken(`std:${l.id}:0_10`)}</td>
                                <td>${resolveToken(`heavy:${l.id}:0_10`)}</td>
                                <td>${resolveToken(`light:${l.id}:11_25`)}</td>
                                <td>${resolveToken(`std:${l.id}:11_25`)}</td>
                                <td>${resolveToken(`heavy:${l.id}:11_25`)}</td>
                            </tr>`;
    }).join('\n');

    return `<div class="calc-table-title">Table 2: Compact vs Regular Home vs Fully Furnished Chennai shifting rates (0–10 km and 11–25 km)</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Table 2: Compact vs Regular Home vs Fully Furnished Chennai shifting rates (0–10 km and 11–25 km)</caption>
                        <thead>
                            <tr>
                                <th scope="col">Load Size</th>
                                <th scope="col">0–10 km<br><small>Compact</small></th>
                                <th scope="col">0–10 km<br><small>Regular Home</small></th>
                                <th scope="col">0–10 km<br><small>Fully Furnished</small></th>
                                <th scope="col">11–25 km<br><small>Compact</small></th>
                                <th scope="col">11–25 km<br><small>Regular Home</small></th>
                                <th scope="col">11–25 km<br><small>Fully Furnished</small></th>
                            </tr>
                        </thead>
                        <tbody>
${rows}
                        </tbody>
                    </table>
                </div>`;
}

const BIKE_CLASS_SHORT = {
    scooty: 'Scooty / Gearless',
    bike_150_250: 'Standard Bike',
    heavy_bike_350: 'Heavy Bike (251cc+)'
};
const BIKE_DIST_SHORT = {
    '0_400': 'Upto 400 km',
    '401_600': '401–600 km',
    '601_1000': '601–1,000 km',
    '1001_2000': '1,001–2,000 km'
};

function renderBikeTable(tableNum = 3) {
    const distHeaders = pricing.bike.distances.map((d) => `<th scope="col">${BIKE_DIST_SHORT[d.id] || escapeHtml(d.label)}</th>`).join('');
    const rows = pricing.bike.classes.map((cls) => {
        const cells = pricing.bike.distances.map((d) => `<td>${resolveToken(`bike:${cls.id}:${d.id}`)}</td>`).join('');
        return `                            <tr><th scope="row">${escapeHtml(BIKE_CLASS_SHORT[cls.id] || cls.label)}</th>${cells}</tr>`;
    }).join('\n');

    return `<div class="calc-table-title">Table ${tableNum}: Bike transport (shared load) estimates by engine class and distance</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Table ${tableNum}: Bike transport (shared load) estimates by engine class and route distance</caption>
                        <thead>
                            <tr><th scope="col">Bike Type</th>${distHeaders}</tr>
                        </thead>
                        <tbody>
${rows}
                        </tbody>
                    </table>
                </div>
                <p class="calc-table-legend">
                    <strong>Vehicle Classes:</strong> Scooty / Gearless (Up to 125cc) &middot; Standard Bike (126cc – 250cc) &middot; Heavy Bike (251cc+ / Royal Enfield / Cruiser)<br>
                    <strong>Example Routes from Chennai:</strong> Upto 400 km (Bangalore, Trichy, Tirupati, Vellore, Pondicherry, Nellore, Tiruvannamalai, Salem, etc.) &middot; 401–600 km (Madurai, Coimbatore, Vijayawada, Mysore, Dindigul, Erode, Kodaikanal, Rameswaram, etc.) &middot; 601–1,000 km (Hyderabad, Kochi, Kozhikode, Visakhapatnam, Thiruvananthapuram, Mangalore, Hubli, Belgaum, etc.) &middot; 1,001–2,000 km (Mumbai, Pune, Delhi, Kolkata, Nagpur, Bhubaneswar, Surat, Ahmedabad, etc.)
                </p>`;
}

function renderAddonsAndAccessTable() {
    const acDis1 = resolveToken('ac_dis:1');
    const acDis2 = resolveToken('ac_dis:2');
    const acDis3 = resolveToken('ac_dis:3');
    const acDisExtra = resolveToken('ac_dis:extra');
    const acFit1 = resolveToken('ac_fit:1');
    const acFit2 = resolveToken('ac_fit:2_each');
    const geyser = resolveToken('geyser');
    const bigFurn = resolveToken('access.big_furniture');
    const zeroRupee = calcCore.formatINR(0);

    return `<div class="calc-table-title">Table 4: Optional add-on services &amp; specialty charges</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Table 4: Optional add-on services and specialty charges</caption>
                        <thead>
                            <tr>
                                <th scope="col">Service / Factor</th>
                                <th scope="col">Standard Charge / Policy</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">AC Dismantle Only</th>
                                <td>${acDis1} / unit. Multiple AC dismantling rates can be negotiated during assessment.</td>
                            </tr>
                            <tr>
                                <th scope="row">AC Dismantle + Re-Fitting</th>
                                <td>${acFit1} / unit. Multiple AC handling rates can be negotiated during assessment.</td>
                            </tr>
                            <tr>
                                <th scope="row">Geyser Re-Fitting</th>
                                <td>${geyser} per unit (available only together with AC Dismantle + Re-Fitting; dismantling free in base quote)</td>
                            </tr>
                            <tr>
                                <th scope="row">Specialty / Heavy Furniture</th>
                                <td>${bigFurn} per item for 3+ door modular wardrobes, hydraulic beds, or Damro cots (confirmed during survey)</td>
                            </tr>
                            <tr>
                                <th scope="row">Narrow Street (&gt;50m Carry)</th>
                                <td>If transport vehicle cannot access the pickup area due to access constraints, our team confirms the additional charges during assessment.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>`;
}

function renderIncludedVsOptionalTable() {
    const zeroRupee = calcCore.formatINR(0);
    return `<div class="calc-table-title">Table 5: What is included free in your base quote vs optional add-ons</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Table 5: What is included free in your base quote vs optional add-ons</caption>
                        <thead>
                            <tr>
                                <th scope="col">Item / Service</th>
                                <th scope="col">Included in Base Quote?</th>
                                <th scope="col">Transparent Rate / Policy</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">House Packing Materials</th>
                                <td>Yes (Included Free)</td>
                                <td>${escapeHtml(facts.packing.house)}</td>
                            </tr>
                            <tr>
                                <th scope="row">1 Bike / Scooty (with Home Load)</th>
                                <td>Yes (Included Free)</td>
                                <td>Carried inside your dedicated home relocation vehicle at ${zeroRupee} extra</td>
                            </tr>
                            <tr>
                                <th scope="row">Standard Cot, Fan &amp; Tube Light Fittings</th>
                                <td>Yes (Included Free)</td>
                                <td>Dismantling and basic refitting at destination</td>
                            </tr>
                            <tr>
                                <th scope="row">Geyser &amp; Aquaguard Dismantling</th>
                                <td>Yes (Included Free)</td>
                                <td>Re-fitting is ${resolveToken('geyser')}/unit when paired with AC Dismantle + Re-Fitting</td>
                            </tr>
                            <tr>
                                <th scope="row">AC Dismantle / Re-Fitting</th>
                                <td>Optional Add-On</td>
                                <td>Dismantle: ${resolveToken('ac_dis:1')}–${resolveToken('ac_dis:3')}; Re-Fitting: ${resolveToken('ac_fit:1')}/unit (multiple units negotiated during assessment)</td>
                            </tr>
                            <tr>
                                <th scope="row">Big / Modular Furniture</th>
                                <td>If Applicable</td>
                                <td>3+ door wardrobe, hydraulic bed, Damro cot — additional charges discussed during assessment.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>`;
}

function renderCalcTablesSection() {
    const srcLine = `<p class="calc-table-source">Source: Ultra Pro quotes, last 6 months &middot; Updated ${resolveToken('meta.last_updated_long')}</p>`;
    return `                <h2 id="house-rates">Chennai House Shifting Rate Tables (All 9 Distance Slabs)</h2>
                <p>
                    The tables below match our interactive calculator formula rupee-for-rupee for standard-density ground-floor moves, plus Compact and Fully Furnished item-volume variations. For full min–max ranges, view our <a href="pricing.html">full Chennai pricing guide</a>.
                </p>
                ${renderLoadGuideBox()}
                ${renderHouseTypicalTable(true)}
                ${srcLine}

                <h3>Compact vs. Regular Home vs. Fully Furnished (Chennai Local &amp; City)</h3>
                ${renderHouseDensityTable()}
                ${srcLine}

                <h2 id="bike-rates">Chennai Bike Transport Rates (Shared Load)</h2>
                <p class="calc-table-note">Estimates for shared-load carrier. Dedicated bike vehicle quoted manually. 601+ km depends on weekly carrier schedule.</p>
                ${renderBikeTable()}
                ${srcLine}

                <h2 id="addons">Add-On Services &amp; Specialty Charges</h2>
                ${renderAddonsAndAccessTable()}
                ${srcLine}

                <h2>What Is Included Free vs. Optional Add-Ons</h2>
                ${renderIncludedVsOptionalTable()}
                ${srcLine}`;
}

function renderCalcExamples() {
    const ex1 = calcCore.calculateHouseEstimate(pricing, {
        load: '1bhk', houseDistance: '0_10', density: 'standard',
        pickupFloor: 0, dropFloor: 0, pickupLift: true, dropLift: true,
        acEnabled: true, acMode: 'fit', acQty: 1, geyserFit: 1
    });
    const ex2 = calcCore.calculateHouseEstimate(pricing, {
        load: '2bhk', houseDistance: '11_25', density: 'standard',
        pickupFloor: 2, dropFloor: 2, pickupLift: false, dropLift: false,
        acEnabled: true, acMode: 'fit', acQty: 2, geyserFit: 0
    });
    const ex3 = calcCore.calculateHouseEstimate(pricing, {
        load: 'few_items', houseDistance: '251_500', density: 'standard', sharedVehicle: true,
        pickupFloor: 0, dropFloor: 0, pickupLift: true, dropLift: true,
        acEnabled: false
    });
    const ex4 = calcCore.calculateBikeEstimate(pricing, {
        bikeClass: 'bike_150_250', bikeDistance: '0_400'
    });

    const zero = calcCore.formatINR(0);
    const stdClsLabel = pricing.bike.classes.find((c) => c.id === 'bike_150_250').label;

    return `                <h2>4 Worked Chennai Cost Examples (Updated ${resolveToken('meta.last_updated_long')})</h2>
                <div class="calc-examples-grid">
                    <div class="calc-example-card">
                        <strong>Example 1: 1 BHK Local + 1 AC Fit + 1 Geyser</strong>
                        <p>
                            0–10 km (Local OMR / Thoraipakkam), Regular Home (${calcCore.formatRange(ex1.coreLow, ex1.coreHigh)}), Ground to Ground (${zero} floor fee), 1 AC Dismantle + Re-Fitting (${calcCore.formatINR(ex1.acFitFee)}), 1 Geyser Re-Fitting (${calcCore.formatINR(ex1.geyserFee)}).
                        </p>
                        <div class="calc-example-total">Total: ${calcCore.formatRange(ex1.grandLow, ex1.grandHigh)}</div>
                    </div>
                    <div class="calc-example-card">
                        <strong>Example 2: 2 BHK City 2F &rarr; 2F No-Lift + 2 AC Fit</strong>
                        <p>
                            11–25 km (Chennai City), Regular Home (${calcCore.formatRange(ex2.coreLow - ex2.accessFee, ex2.coreHigh - ex2.accessFee)}), 4 combined non-lift floors (${calcCore.formatINR(ex2.accessFee)}), 2 AC Dismantle + Re-Fitting (${calcCore.formatINR(ex2.acFitFee)}).
                        </p>
                        <div class="calc-example-total">Total: ${calcCore.formatRange(ex2.grandLow, ex2.grandHigh)}</div>
                    </div>
                    <div class="calc-example-card">
                        <strong>Example 3: Few Items Bangalore Shared (-50%)</strong>
                        <p>
                            Few Items Only, 251–500 km (Bangalore), Shared Vehicle -50% multiplier applied, Regular Home, Ground to Ground, no add-ons.
                        </p>
                        <div class="calc-example-total">Total: ${calcCore.formatRange(ex3.grandLow, ex3.grandHigh)}</div>
                    </div>
                    <div class="calc-example-card">
                        <strong>Example 4: ${escapeHtml(stdClsLabel)} (Chennai &rarr; Bangalore)</strong>
                        <p>
                            Up to 400 km intercity bike transport, Shared Load carrier, includes ${escapeHtml(facts.packing.bike)}.
                        </p>
                        <div class="calc-example-total">Estimate: ${calcCore.formatINR(ex4.est)}</div>
                    </div>
                </div>`;
}

function renderCalcTrust() {
    return `                <h2>Why Chennai families choose Ultra Pro</h2>
                <div class="calc-trust-grid">
                    <div class="calc-trust-card">
                        <strong>${facts.rating}&#9733; on Google (${facts.reviews} reviews)</strong>
                        <p>Verified customer feedback across ${facts.moves}+ completed house and vehicle moves.</p>
                    </div>
                    <div class="calc-trust-card">
                        <strong>MSME &amp; ${facts.member_of} Registered</strong>
                        <p>Govt. MSME (${facts.msme}) and ${facts.member_of_full} member based at VGP Avenue, Okkiyam Thoraipakkam, Chennai – ${facts.address.postalCode}.</p>
                    </div>
                    <div class="calc-trust-card">
                        <strong>In-House Crew &amp; Video Survey</strong>
                        <p>Handled by Ultra Pro’s own trained team—not broker subcontracting—confirmed via fast WhatsApp photo/video survey (${facts.hours.display}).</p>
                    </div>
                    <div class="calc-trust-card">
                        <strong>Basic Assurance &amp; Transit Insurance</strong>
                        <p>${escapeHtml(facts.insurance.summary)}</p>
                    </div>
                </div>`;
}

function renderCalcFaqHtml() {
    const items = faqCalc.map((item, idx) => {
        return `                    <div class="calc-faq-item">
                        <h3>${idx + 1}. ${escapeHtml(resolveTokens(item.q))}</h3>
                        <p>${escapeHtml(resolveTokens(item.a))}</p>
                    </div>`;
    }).join('\n');
    return `                <h2 id="faq">Frequently asked questions</h2>
                <div class="calc-faq-list">
${items}
                </div>`;
}

function renderCalcSchemaScript() {
    const calcUrl = `${facts.domain}/packers-and-movers-cost-calculator-chennai.html`;
    const orgNode = buildOrganizationNode();
    const websiteNode = buildWebSiteNode();
    const serviceNode = buildLocalCityOfferCatalog();
    const breadcrumbNode = {
        '@type': 'BreadcrumbList',
        '@id': `${calcUrl}#breadcrumb`,
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${facts.domain}/` },
            { '@type': 'ListItem', position: 2, name: 'Cost Calculator Chennai', item: calcUrl }
        ]
    };
    const webAppNode = {
        '@type': 'WebApplication',
        '@id': `${calcUrl}#calculator`,
        name: 'Chennai Packers and Movers Cost Calculator',
        url: calcUrl,
        applicationCategory: 'UtilityApplication',
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript',
        description: `Instant Chennai house shifting and bike transport cost calculator built from ${facts.quotes_count}+ recent Ultra Pro quotes.`,
        areaServed: 'Chennai, Tamil Nadu',
        featureList: 'House size & volume presets, 9 distance slabs, Working lift & non-lift staircase handling, Few Items Shared Vehicle (-50%), AC & Geyser add-ons, Bike transport shared-load estimator, Zero-login estimate breakdown',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'INR'
        }
    };
    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${calcUrl}#webpage`,
        url: calcUrl,
        name: 'Packers & Movers Cost Calculator Chennai | Ultra Pro',
        description: resolveToken('std:1bhk:0_10') + ' 1 BHK Chennai shifting guide & instant calculator.',
        datePublished: '2026-06-01',
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        about: { '@id': `${facts.domain}/#organization` },
        primaryImageOfPage: {
            '@type': 'ImageObject',
            url: `${facts.domain}/images/og/cost-calculator-chennai.jpg`,
            width: 1200,
            height: 630
        },
        breadcrumb: { '@id': `${calcUrl}#breadcrumb` },
        mainEntity: { '@id': `${calcUrl}#calculator` }
    };
    const faqNode = buildFaqSchemaNode(faqCalc, calcUrl);

    const graph = {
        '@context': 'https://schema.org',
        '@graph': [orgNode, websiteNode, webPageNode, breadcrumbNode, webAppNode, serviceNode, faqNode]
    };
    return `    <script type="application/ld+json">\n${JSON.stringify(graph, null, 2)}\n    </script>`;
}

// ---------- PRICING PAGE GENERATORS ----------
function renderPricingHeroCopy() {
    const fewMin = calcCore.formatINR(pricing.house.rates.few_items['0_10'].min);
    const bhkMin = calcCore.formatINR(pricing.house.rates['1bhk']['0_10'].min);
    const rkMin = calcCore.formatINR(pricing.house.rates['1rk']['0_10'].min);
    return `                <h1 class="hero-mini-title">Packers &amp; Movers Pricing in Chennai (2026 Rates)</h1>
                <p class="pricing-badge">
                    <i class="fas fa-tags"></i> Few Items start from ${fewMin}* &bull; 1 RK from ${rkMin}* &bull; 1 BHK House Shifting from ${bhkMin}*
                </p>
                <div class="pricing-hero-cta-row">
                    <a href="packers-and-movers-cost-calculator-chennai.html" class="btn btn--primary">
                        Check your moving cost
                    </a>
                </div>
                <p class="calc-trust-strip" aria-label="Verified credentials">
                    &#9733; ${facts.rating} on Google (${facts.reviews} reviews) &middot; ${facts.moves}+ moves completed &middot; MSME registered &middot; ${facts.member_of} member
                </p>
                <p class="hero-updated-right">Updated ${resolveToken('meta.last_updated_long')}</p>`;
}

function renderPricingScope() {
    const dis1 = resolveToken('ac_dis:1');
    const dis3 = resolveToken('ac_dis:3');
    const disEx = resolveToken('ac_dis:extra');
    const fit1 = resolveToken('ac_fit:1');
    const fit2 = resolveToken('ac_fit:2_each');
    const geyser = resolveToken('geyser');
    return `                        <div class="pricing-scope-strip">
                            <div class="scope-strip-item">
                                <i class="fas fa-box-open scope-icon-addon" aria-hidden="true"></i>
                                <span><strong>Base Quote Includes:</strong> ${escapeHtml(facts.packing.house)}, loading, transit, unloading + <strong>basic furniture, geyser &amp; fan dismantling</strong></span>
                            </div>
                            <div class="scope-strip-item">
                                <i class="fas fa-plug-circle-bolt scope-icon-addon" aria-hidden="true"></i>
                                <span><strong>Add-on:</strong> AC dismantle &amp; Re-fitting ${dis1}–${dis3}</span>
                            </div>
                            <div class="scope-strip-item">
                                <i class="fas fa-shield-halved scope-icon-lock" aria-hidden="true"></i>
                                <span><strong>100% Locked-In Quotes:</strong> (<a href="#pricing-guarantee" class="scope-link">See Survey &amp; Access Exceptions <i class="fas fa-arrow-down" aria-hidden="true"></i></a>)</span>
                            </div>
                        </div>`;
}

function renderHouseFullMinMaxTable() {
    const dists = pricing.house.distances;
    const ths = dists.map((d) => `<th scope="col">${DIST_SHORT_LABELS[d.id] || escapeHtml(d.label)}</th>`).join('');
    const rows = pricing.house.loads.map((l) => {
        const tds = dists.map((d) => `<td>${resolveToken(`full:${l.id}:${d.id}`)}</td>`).join('');
        const label = l.id === 'few_items' ? 'Few Items Only' : escapeHtml(l.label);
        return `                                    <tr><th scope="row">${label}</th>${tds}</tr>`;
    }).join('\n');

    return `<div class="calc-table-title">Table 2: Full Min–Max Chennai House Shifting Rates Across 9 Distance Slabs (Compact to Fully Furnished)</div>
                    <div class="calc-table-scroll">
                        <div class="table-swipe-hint">Swipe &rarr;</div>
                        <table class="pricing-table pricing-table--sticky-first pricing-table--wide">
                            <caption>Table 2: Full Min–Max Chennai House Shifting Rates Across 9 Distance Slabs (Compact to Fully Furnished)</caption>
                            <thead>
                                <tr><th scope="col">Load Size</th>${ths}</tr>
                            </thead>
                            <tbody>
${rows}
                                <tr>
                                    <th scope="row">Office Relocation</th>
                                    <td colspan="9">Custom pricing based on workstation count &amp; IT equipment survey</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>`;
}

function renderPricingTablesBlock() {
    const srcLine = `<p class="calc-table-source">Source: Ultra Pro quotes, last 6 months &middot; Updated ${resolveToken('meta.last_updated_long')}</p>`;
    const faqHtml = faqPricing.map((item, idx) => `                    <div class="calc-faq-item">
                        <h3>${idx + 1}. ${escapeHtml(resolveTokens(item.q))}</h3>
                        <p>${escapeHtml(resolveTokens(item.a))}</p>
                    </div>`).join('\n');

    return `                    <div class="pricing-table-container">
                        <h2 id="typical-rates">Standard House Shifting Rates (Regular Home)</h2>
                        <p>
                            The <strong>Standard</strong> table below shows regular family household volumes (medium load), whereas the <strong>Full Range</strong> table below shows the widest minimum-to-maximum range across compact (light load) and heavily furnished homes.
                        </p>
                        ${renderLoadGuideBox()}
                        ${renderHouseTypicalTable(true)}
                        ${srcLine}
${renderPricingScope()}
                        <p class="calc-table-note" style="margin:-10px 0 18px;">*Starting rate = lowest quote we have given for that service. Your final quote depends on the survey.</p>

                        <h2 id="full-ranges" class="u-mt-24">Full Min–Max Moving Ranges</h2>
                        ${renderHouseFullMinMaxTable()}
                        ${srcLine}

                        <h2 id="bike-rates" class="u-mt-24">Bike Transport Rates in Chennai (Shared Load)</h2>
                        <p class="calc-table-note">Estimates for shared-load carrier. Dedicated bike vehicle quoted manually. 601+ km depends on weekly carrier schedule. Every two-wheeler includes ${escapeHtml(facts.packing.bike)}.</p>
                        ${renderBikeTable()}
                        ${srcLine}

                        <h2 id="addon-access" class="u-mt-24">Add-On Services &amp; Specialty Charges</h2>
                        ${renderAddonsAndAccessTable()}
                        ${srcLine}

                        <div class="pricing-mid-cta u-mt-24 u-text-center">
                            <a href="packers-and-movers-cost-calculator-chennai.html" class="btn btn--primary btn--lg">
                                Check your moving cost
                            </a>
                        </div>

                        <h2 id="what-affects" class="u-mt-24">What Affects Your Quote</h2>
                        <p>
                            Every Ultra Pro rate sheet is built from ${facts.quotes_count}+ quotes issued in the last 6 months and updated roughly every 6 months (last updated: ${resolveToken('meta.last_updated_long')}). Your written price depends on distance slab, things volume (Compact vs Regular vs Fully Furnished), floor level and service-lift access, specialty furniture (${resolveToken('access.big_furniture')}/item), narrow-street carries, and optional AC/geyser fitting.
                        </p>
                    </div>

                    <div id="pricing-guarantee" class="pricing-guarantee-box u-mt-32">
                        <h2 class="guarantee-title"><i class="fas fa-shield-halved" aria-hidden="true"></i> What Locked-In Pricing Means?</h2>
                        <div class="pricing-trust-list">
                            <div class="trust-item">
                                <i class="fas fa-check-circle" aria-hidden="true"></i>
                                <div class="trust-item-text">
                                    <strong>Directly from Recent Real Quotes:</strong>
                                    About 9 in 10 recent Ultra Pro quotes fell inside the calculator range shown. Larger-than-expected inventories/things may quote 5–10% higher after survey.
                                </div>
                            </div>
                            <div class="trust-item">
                                <i class="fas fa-check-circle" aria-hidden="true"></i>
                                <div class="trust-item-text">
                                    <strong>Written Quote Locked Upon Confirmation:</strong>
                                    The table and calculator show the range our quotes are normally given in. After a quick video call or on-site survey we give a written quote, and once you confirm the booking we do not change it.
                                    <br><small><em>(<strong>Exceptions:</strong> If your home has a lot of extra items or access problems—for example a long walk to the truck, or a working lift that cannot take most items—the survey or moving-day assessment may price higher, and we inform you upfront before proceeding.)</em></small>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div id="insurance-assurance" class="pricing-guarantee-box u-mt-24">
                        <h2 class="guarantee-title"><i class="fas fa-umbrella" aria-hidden="true"></i> Insurance &amp; Assurance</h2>
                        <p style="margin:0; line-height:1.65;">
                            ${escapeHtml(facts.insurance.summary)} Read our full <a href="policy.html" style="color:var(--color-primary); text-decoration:underline;">service terms and insurance policy</a> or browse <a href="gallery.html" style="color:var(--color-primary); text-decoration:underline;">real move photos</a>.
                        </p>
                    </div>

                    <section id="pricing-faq" class="pricing-faq-section u-mt-32">
                        <h2>Pricing Frequently Asked Questions</h2>
                        <div class="calc-faq-list">
${faqHtml}
                        </div>
                    </section>`;
}

function renderPricingSchemaScript() {
    const pageUrl = `${facts.domain}/pricing.html`;
    const orgNode = buildOrganizationNode();
    const websiteNode = buildWebSiteNode();
    const serviceNode = buildLocalCityOfferCatalog();
    const breadcrumbNode = {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${facts.domain}/` },
            { '@type': 'ListItem', position: 2, name: 'Pricing Guide', item: pageUrl }
        ]
    };
    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Packers & Movers Rates Chennai 2026 | Pricing – Ultra Pro',
        description: `Chennai house shifting and bike transport pricing guide updated ${resolveToken('meta.last_updated_long')}.`,
        datePublished: '2026-06-01',
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        about: { '@id': `${facts.domain}/#organization` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` }
    };
    const faqNode = buildFaqSchemaNode(faqPricing, pageUrl);
    return `    <script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': [orgNode, websiteNode, webPageNode, breadcrumbNode, serviceNode, faqNode] }, null, 2)}\n    </script>`;
}

// ---------- INDEX & FAQ SCHEMAS ----------
function renderIndexSchemaScript() {
    const pageUrl = `${facts.domain}/`;
    const orgNode = buildOrganizationNode();
    const websiteNode = buildWebSiteNode();

    const oneBhkBand = calcCore.computeHouseDensityBand(pricing, '1bhk', '0_10', 'standard', false);
    const twoBhkBand = calcCore.computeHouseDensityBand(pricing, '2bhk', '0_10', 'standard', false);
    const bikeBlrMin = pricing.bike.rates.scooty['0_400'];
    const bikeBlrMax = pricing.bike.rates.heavy_bike_350['0_400'];

    orgNode.hasOfferCatalog = {
        '@type': 'OfferCatalog',
        name: 'Relocation and Transport Services',
        itemListElement: [
            {
                '@type': 'Offer',
                itemOffered: { '@type': 'Service', name: '1 BHK Local House Shifting in Chennai (0–10 km)', serviceType: 'Home Relocation' },
                priceSpecification: { '@type': 'PriceSpecification', minPrice: String(oneBhkBand.low), maxPrice: String(oneBhkBand.high), priceCurrency: 'INR' }
            },
            {
                '@type': 'Offer',
                itemOffered: { '@type': 'Service', name: '2 BHK Local House Shifting in Chennai (0–10 km)', serviceType: 'Home Relocation' },
                priceSpecification: { '@type': 'PriceSpecification', minPrice: String(twoBhkBand.low), maxPrice: String(twoBhkBand.high), priceCurrency: 'INR' }
            },
            {
                '@type': 'Offer',
                itemOffered: { '@type': 'Service', name: 'Bike Transport Service from Chennai to Bangalore (Shared Load)', serviceType: 'Two-Wheeler Relocation' },
                priceSpecification: { '@type': 'PriceSpecification', minPrice: String(bikeBlrMin), maxPrice: String(bikeBlrMax), priceCurrency: 'INR' }
            },
            {
                '@type': 'Offer',
                itemOffered: { '@type': 'Service', name: 'Office Relocation in Chennai', serviceType: 'Commercial Moving' }
            }
        ]
    };

    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Packers and Movers in Chennai (Thoraipakkam, OMR) | Ultra Pro',
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        about: { '@id': `${facts.domain}/#organization` }
    };

    return `    <script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': [orgNode, websiteNode, webPageNode] }, null, 2)}\n    </script>`;
}

function renderFaqVisibleHtml() {
    return faqMain.categories.map((cat) => {
        const cards = cat.items.map((item, idx) => {
            const activeCls = idx === 0 && cat === faqMain.categories[0] ? ' active' : '';
            return `                    <div class="service-group${activeCls}" data-service="${escapeHtml(item.service)}">
                        <button class="service-trigger">
                            <span>${escapeHtml(resolveTokens(item.q))}</span>
                            <i class="fas fa-chevron-right mobile-arrow"></i>
                        </button>
                        <div class="service-panel">
                            <p>${escapeHtml(resolveTokens(item.a))}</p>
                        </div>
                    </div>`;
        }).join('\n\n');

        return `                <h2 class="faq-category-title">${escapeHtml(cat.title)}</h2>
                <div class="faq-modern-stack">
${cards}
                </div>`;
    }).join('\n\n');
}

function renderFaqPageSchemaScript() {
    const pageUrl = `${facts.domain}/faq.html`;
    const allItems = faqMain.categories.flatMap((c) => c.items);
    const breadcrumbNode = {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${facts.domain}/` },
            { '@type': 'ListItem', position: 2, name: 'FAQ', item: pageUrl }
        ]
    };
    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'FAQ - Ultra Pro Packers | Common Moving Questions',
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` }
    };
    const faqNode = buildFaqSchemaNode(allItems, pageUrl);
    return `    <script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': [buildOrganizationNode(), buildWebSiteNode(), webPageNode, breadcrumbNode, faqNode] }, null, 2)}\n    </script>`;
}

function renderSimpleOrgSchemaScript(pageUrl, pageName) {
    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: pageName,
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        about: { '@id': `${facts.domain}/#organization` }
    };
    return `    <script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': [buildOrganizationNode(), buildWebSiteNode(), webPageNode] }, null, 2)}\n    </script>`;
}

function renderThoraipakkamAddonsText() {
    const dis1 = resolveToken('ac_dis:1');
    const dis3 = resolveToken('ac_dis:3');
    const disEx = resolveToken('ac_dis:extra');
    const fit1 = resolveToken('ac_fit:1');
    const fit2 = resolveToken('ac_fit:2_each');
    const geyser = resolveToken('geyser');
    return `                        <p>AC dismantle ${dis1}–${dis3} (1–3 units, +${disEx} per extra unit), AC dismantle + re-fit ${fit1} (1 unit) / ${fit2} per unit (2+), geyser re-fit ${geyser} (with AC re-fit), bike/car shifting with home relocation &amp; additional items outside the quote agreement.</p>`;
}

function renderThoraipakkamRatesBlock() {
    const srcLine = `<p class="calc-table-source">Source: Ultra Pro quotes, last 6 months &middot; Updated ${resolveToken('meta.last_updated_long')}</p>`;
    const houseRows = pricing.house.loads.map((l) => {
        const label = l.id === 'few_items' ? 'Few Items Only' : escapeHtml(l.label);
        const cells = ['0_10', '11_25', '251_500'].map((dId) => {
            const typ = resolveToken(`std:${l.id}:${dId}`);
            return `<td>${typ}</td>`;
        }).join('');
        return `                                <tr><th scope="row">${label}</th>${cells}</tr>`;
    }).join('\n');

    return `                <p class="hero-updated-right" style="color:#475569; margin:0 0 10px;">Rates updated ${resolveToken('meta.last_updated_long')}</p>
                ${renderLoadGuideBox()}
                <div class="calc-table-title">Table 1: Thoraipakkam Standard Home Shifting Rates (Average Household Load, Ground-to-Ground)</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Table 1: Thoraipakkam Standard Home Shifting Rates (Average Household Load, Ground-to-Ground)</caption>
                        <thead>
                            <tr>
                                <th scope="col">Load Size</th>
                                <th scope="col">Within Thoraipakkam<br><small>(0–10 km)</small></th>
                                <th scope="col">Chennai City<br><small>(11–25 km)</small></th>
                                <th scope="col">Bangalore<br><small>(251–500 km)</small></th>
                            </tr>
                        </thead>
                        <tbody>
${houseRows}
                        </tbody>
                    </table>
                </div>
                ${srcLine}

                <h3 style="margin-top:24px; margin-bottom:6px; font-size:1.15rem; color:#0f172a;">Two-Wheeler &amp; Bike Transport Rates from Thoraipakkam</h3>
                <p class="calc-table-note">Shared-load estimates; dedicated vehicle quoted manually. Every two-wheeler includes ${escapeHtml(facts.packing.bike)}.</p>
                ${renderBikeTable(2)}
                ${srcLine}

                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px 18px; margin-top:14px; font-size:13px; color:#475569; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <span><i class="fas fa-info-circle" aria-hidden="true"></i> Base quotes include ${escapeHtml(facts.packing.house)}, loading, transit, unloading &amp; standard fittings.</span>
                    <a href="packers-and-movers-cost-calculator-chennai.html" style="color:#dc2626; font-weight:700; text-decoration:underline;">Check your Ultra Pro moving cost &rarr;</a>
                </div>`;
}

function renderThoraipakkamAreasBlock() {
    // Distance slabs pre-filled for common Thoraipakkam routes; owner should verify exact km slabs (TODO_OWNER)
    const areaRoutes = [
        { area: 'Perungudi / Kandhanchavadi', slab: '0_10', slabLabel: '0–10 km (Local OMR)' },
        { area: 'Sholinganallur / Karapakkam', slab: '0_10', slabLabel: '0–10 km (Local OMR)' },
        { area: 'Velachery / Pallikaranai', slab: '0_10', slabLabel: '0–10 km (Near Hub)' },
        { area: 'Adyar / Thiruvanmiyur / Besant Nagar', slab: '11_25', slabLabel: '11–25 km (City)' },
        { area: 'Guindy / T. Nagar / Mylapore', slab: '11_25', slabLabel: '11–25 km (City)' },
        { area: 'Anna Nagar / Vadapalani', slab: '11_25', slabLabel: '11–25 km (City)' },
        { area: 'Tambaram / Chromepet / Medavakkam', slab: '11_25', slabLabel: '11–25 km (South Chennai)' },
        { area: 'Porur / Ambattur / Sriperumbudur', slab: '26_50', slabLabel: '26–50 km (Outer City)' }
    ];
    const rows = areaRoutes.map((r) => {
        const bhk1 = resolveToken(`std:1bhk:${r.slab}`);
        const bhk2 = resolveToken(`std:2bhk:${r.slab}`);
        return `                                <tr>
                                    <th scope="row">${escapeHtml(r.area)}</th>
                                    <td>${escapeHtml(r.slabLabel)}</td>
                                    <td>${bhk1}</td>
                                    <td>${bhk2}</td>
                                </tr>`;
    }).join('\n');

    return `                <div class="calc-table-title">Standard regular-home shifting rates from Thoraipakkam to major Chennai localities (ground floor, direct gate access)</div>
                <div class="calc-table-scroll">
                    <div class="table-swipe-hint">Swipe &rarr;</div>
                    <table class="pricing-table pricing-table--sticky-first">
                        <caption>Moving from Thoraipakkam to popular Chennai areas (1 BHK &amp; 2 BHK standard range)</caption>
                        <thead>
                            <tr>
                                <th scope="col">Destination Area</th>
                                <th scope="col">Approx. Distance Slab</th>
                                <th scope="col">Standard 1 BHK</th>
                                <th scope="col">Standard 2 BHK</th>
                            </tr>
                        </thead>
                        <tbody>
${rows}
                        </tbody>
                    </table>
                </div>
                <!-- TODO_OWNER: confirm exact distance slabs for Thoraipakkam-to-Chennai area routes -->
                <p class="calc-table-source">Source: Ultra Pro quotes, last 6 months &middot; Updated ${resolveToken('meta.last_updated_long')}. Approximate route slabs — exact km confirmed on call/WhatsApp.</p>`;
}

function renderThoraipakkamMapBlock() {
    const hasGbp = facts.gbp_url && !facts.gbp_url.includes('TODO_OWNER');
    const gbpLink = hasGbp
        ? `\n                        <a href="${escapeHtml(facts.gbp_url)}" target="_blank" rel="noopener" class="btn btn--secondary" style="display:inline-flex; align-items:center; gap:8px; margin-top:10px;">
                            <i class="fas fa-map-location-dot" aria-hidden="true"></i> View on Google Maps / read reviews
                        </a>`
        : '';

    return `                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:22px; align-items:stretch;">
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:22px;">
                        <h3 style="margin:0 0 10px; font-size:1.15rem; color:#0f172a;">Ultra Pro Packers &amp; Movers — Thoraipakkam Head Office</h3>
                        <address style="font-style:normal; color:#334155; line-height:1.65; margin-bottom:12px;">
                            <strong>${escapeHtml(facts.brand_name)}</strong><br>
                            ${escapeHtml(facts.address.street)}<br>
                            ${escapeHtml(facts.address.locality)}, ${escapeHtml(facts.address.region_full)} – ${escapeHtml(facts.address.postalCode)}<br>
                            <strong>Phone:</strong> <a href="tel:${escapeHtml(facts.phone_primary)}" style="color:#dc2626; font-weight:600;">${escapeHtml(facts.phone_primary_display)}</a><br>
                            <strong>Hours:</strong> Calls &amp; quotes: ${escapeHtml(facts.hours.display)}
                        </address>${gbpLink}
                    </div>
                    <div style="border-radius:12px; overflow:hidden; border:1px solid #e2e8f0; min-height:240px; background:#e2e8f0;">
                        <iframe
                            title="Ultra Pro Packers and Movers Thoraipakkam Google Map"
                            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.4856072880466!2d80.2318992!3d12.940748399999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a525d294572ece5%3A0xd4038ade54615b85!2sUltra%20Pro%20Packers%20and%20Movers!5e0!3m2!1sen!2sin!4v1774439926395!5m2!1sen!2sin"
                            width="100%"
                            height="100%"
                            style="border:0; min-height:240px; display:block;"
                            allowfullscreen=""
                            loading="lazy"
                            referrerpolicy="no-referrer-when-downgrade"></iframe>
                    </div>
                </div>`;
}

function renderThoraipakkamFaqHtml() {
    return faqThoraipakkam.map((item) => `                    <div class="service-group" data-service="${escapeHtml(item.id)}">
                        <button class="service-trigger">
                            <span>${escapeHtml(resolveTokens(item.q))}</span>
                            <i class="fas fa-chevron-right mobile-arrow"></i>
                        </button>
                        <div class="service-panel">
                            <p>${escapeHtml(resolveTokens(item.a))}</p>
                        </div>
                    </div>`).join('\n\n');
}

function renderThoraipakkamSchemaScript() {
    const pageUrl = `${facts.domain}/packers-and-movers-thoraipakkam-chennai.html`;
    const orgNode = buildOrganizationNode();
    orgNode.areaServed = [
        'Thoraipakkam', 'Okkiyam Thoraipakkam', 'Mettukuppam', 'OMR IT Corridor',
        'Perungudi', 'Kandhanchavadi', 'Karapakkam', 'Sholinganallur', 'Velachery'
    ];
    const breadcrumbNode = {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${facts.domain}/` },
            { '@type': 'ListItem', position: 2, name: 'Thoraipakkam Packers and Movers', item: pageUrl }
        ]
    };
    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Packers and Movers in Thoraipakkam, Chennai | Ultra Pro',
        description: 'Household shifting, office relocation, and bike transport in Thoraipakkam, Chennai with written locked-in pricing.',
        dateModified: pricing.meta.last_updated,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${facts.domain}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` }
    };
    return `    <script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': [orgNode, buildWebSiteNode(), webPageNode, breadcrumbNode, buildFaqSchemaNode(faqThoraipakkam, pageUrl)] }, null, 2)}\n    </script>`;
}

// ---------- UPDATE FILES ----------
const PAGE_CONFIGS = [
    { file: 'index.html', navKey: null, alwaysNoindex: false },
    { file: 'pricing.html', navKey: 'pricing', alwaysNoindex: false },
    { file: 'packers-and-movers-cost-calculator-chennai.html', navKey: 'calculator', alwaysNoindex: false },
    { file: 'gallery.html', navKey: 'gallery', alwaysNoindex: false },
    { file: 'faq.html', navKey: 'faq', alwaysNoindex: false },
    { file: 'policy.html', navKey: 'policy', alwaysNoindex: false },
    { file: 'thank-you.html', navKey: null, alwaysNoindex: true },
    { file: 'packers-and-movers-thoraipakkam-chennai.html', navKey: null, alwaysNoindex: false }
];

function buildAll() {
    // 1. Update calculator.js fallback JSON block
    const calcJsPath = path.join(ROOT, 'calculator.js');
    let calcJs = fs.readFileSync(calcJsPath, 'utf8');
    const fallbackCode = `    const FALLBACK_CONFIG = ${JSON.stringify(pricing, null, 2).replace(/\n/g, '\n    ')};`;
    calcJs = replaceJsAutoBlock(calcJs, 'FALLBACK', fallbackCode);
    const factsCode = `    const FALLBACK_SITE_FACTS = ${JSON.stringify({
        hours_display: facts.hours.display,
        analytics: facts.analytics,
        packing: facts.packing
    }, null, 2).replace(/\n/g, '\n    ')};`;
    calcJs = replaceJsAutoBlock(calcJs, 'SITE_FACTS', factsCode);
    fs.writeFileSync(calcJsPath, calcJs, 'utf8');

    // 2. Update HTML pages
    for (const pg of PAGE_CONFIGS) {
        const fullPath = path.join(ROOT, pg.file);
        let html = fs.readFileSync(fullPath, 'utf8');

        html = replaceAutoBlock(html, 'HEADER', renderHeaderForPage(pg.navKey));
        html = replaceAutoBlock(html, 'ROBOTS', renderRobotsMeta(pg.alwaysNoindex));

        if (pg.file === 'packers-and-movers-cost-calculator-chennai.html') {
            const calcDesc = escapeHtml(resolveToken('std:1bhk:0_10').replace(/[^\x00-\x7F]/g, (c) => c) ? `1 BHK shifting in Chennai: ${resolveToken('std:1bhk:0_10')} (0–10 km). Get a tight estimate from real quotes in 30 seconds. No phone number needed. Ultra Pro, Thoraipakkam.` : '');
            const calcMetaHead = `    <meta name="description" content="${calcDesc}">
    <meta property="og:description" content="${calcDesc}">
    <meta name="twitter:description" content="${calcDesc}">`;
            html = replaceAutoBlock(html, 'CALC_META_DESC', calcMetaHead);
            html = replaceAutoBlock(html, 'CALC_SCHEMA', renderCalcSchemaScript());
            html = replaceAutoBlock(html, 'CALC_HERO_COPY', renderCalcHeroCopy());
            html = replaceAutoBlock(html, 'CALC_QUICK_ANSWER', renderCalcQuickAnswer());
            html = replaceAutoBlock(html, 'CALC_METHODOLOGY', renderCalcMethodology());
            html = replaceAutoBlock(html, 'CALC_TABLES', renderCalcTablesSection());
            html = replaceAutoBlock(html, 'CALC_EXAMPLES', renderCalcExamples());
            html = replaceAutoBlock(html, 'CALC_TRUST', renderCalcTrust());
            html = replaceAutoBlock(html, 'CALC_FAQ', renderCalcFaqHtml());
        } else if (pg.file === 'pricing.html') {
            const prDesc = escapeHtml(`Chennai packers & movers rates 2026: 1 BHK ${resolveToken('std:1bhk:0_10')}, 2 BHK ${resolveToken('std:2bhk:0_10')} (0–10 km). Full distance & bike tables. Ultra Pro, Thoraipakkam.`);
            const prMeta = `    <meta name="description" content="${prDesc}">
    <meta property="og:description" content="${prDesc}">
    <meta name="twitter:description" content="${prDesc}">`;
            html = replaceAutoBlock(html, 'PRICING_META_DESC', prMeta);
            html = replaceAutoBlock(html, 'PRICING_SCHEMA', renderPricingSchemaScript());
            html = replaceAutoBlock(html, 'PRICING_HERO_COPY', renderPricingHeroCopy());
            html = replaceAutoBlock(html, 'PRICING_TABLES', renderPricingTablesBlock());
        } else if (pg.file === 'index.html') {
            const idxDesc = escapeHtml(`Packers & movers in Chennai (Thoraipakkam, OMR): house shifting, bike & office moves. ${facts.rating}★ on Google, ${facts.moves}+ moves. See real rates & get a quote.`);
            html = replaceAutoBlock(html, 'INDEX_META_DESC', `    <meta name="description" content="${idxDesc}">
    <meta property="og:description" content="${idxDesc}">
    <meta name="twitter:description" content="${idxDesc}">`);
            html = replaceAutoBlock(html, 'INDEX_SCHEMA', renderIndexSchemaScript());
        } else if (pg.file === 'faq.html') {
            html = replaceAutoBlock(html, 'FAQ_SCHEMA', renderFaqPageSchemaScript());
            html = replaceAutoBlock(html, 'FAQ_LIST', renderFaqVisibleHtml());
        } else if (pg.file === 'gallery.html') {
            html = replaceAutoBlock(html, 'ORG_SCHEMA', renderSimpleOrgSchemaScript(`${facts.domain}/gallery.html`, 'Gallery - Ultra Pro Packers | Our Recent Shifting Works'));
        } else if (pg.file === 'policy.html') {
            html = replaceAutoBlock(html, 'ORG_SCHEMA', renderSimpleOrgSchemaScript(`${facts.domain}/policy.html`, 'Our Policy - Ultra Pro Packers | Terms & Conditions'));
        } else if (pg.file === 'packers-and-movers-thoraipakkam-chennai.html') {
            const thDesc = escapeHtml(`Packers and movers in Thoraipakkam & OMR, Chennai: 1 BHK local shifting ${resolveToken('std:1bhk:0_10')}. In-house crew, written quotes. Calls ${facts.hours.display}.`);
            const thMeta = `    <meta name="description" content="${thDesc}">
    <meta property="og:description" content="${thDesc}">
    <meta name="twitter:description" content="${thDesc}">`;
            html = replaceAutoBlock(html, 'THORAIPAKKAM_META_DESC', thMeta);
            html = replaceAutoBlock(html, 'THORAIPAKKAM_SCHEMA', renderThoraipakkamSchemaScript());
            html = replaceAutoBlock(html, 'THORAIPAKKAM_ADDONS', renderThoraipakkamAddonsText());
            html = replaceAutoBlock(html, 'THORAIPAKKAM_RATES', renderThoraipakkamRatesBlock());
            html = replaceAutoBlock(html, 'THORAIPAKKAM_AREAS', renderThoraipakkamAreasBlock());
            html = replaceAutoBlock(html, 'THORAIPAKKAM_MAP', renderThoraipakkamMapBlock());
            html = replaceAutoBlock(html, 'THORAIPAKKAM_FAQ', renderThoraipakkamFaqHtml());
        }

        html = updateAutoTokens(html);
        fs.writeFileSync(fullPath, html, 'utf8');
    }

    // 3. Update sitemap.xml lastmod for calculator and pricing pages (A4.4)
    const sitemapPath = path.join(ROOT, 'sitemap.xml');
    let sitemap = fs.readFileSync(sitemapPath, 'utf8');
    const updatedDate = pricing.meta.last_updated;
    for (const targetLoc of [
        `${facts.domain}/packers-and-movers-cost-calculator-chennai.html`,
        `${facts.domain}/pricing.html`,
        `${facts.domain}/faq.html`,
        `${facts.domain}/packers-and-movers-thoraipakkam-chennai.html`,
        `${facts.domain}/`
    ]) {
        const re = new RegExp(`(<loc>${targetLoc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<\\/loc>\\s*<lastmod>)[^<]+(<\\/lastmod>)`);
        sitemap = sitemap.replace(re, `$1${updatedDate}$2`);
    }
    fs.writeFileSync(sitemapPath, sitemap, 'utf8');

    // 4. Write Netlify _headers for staging safety (G1.1)
    const headersPath = path.join(ROOT, '_headers');
    if (BUILD_ENV === 'staging') {
        fs.writeFileSync(headersPath, '/*\n  X-Robots-Tag: noindex, nofollow\n', 'utf8');
    } else {
        fs.writeFileSync(headersPath, '/thank-you.html\n  X-Robots-Tag: noindex, nofollow\n', 'utf8');
    }

    console.log(`[build.js] Completed successfully (env=${BUILD_ENV}, pricing v${pricing.meta.version}, updated=${pricing.meta.last_updated}).`);
}

buildAll();
