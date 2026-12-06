#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const calcCore = require('../calculator-core.js');

const ROOT = path.resolve(__dirname, '..');
const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pricing-config.json'), 'utf8'));
const calcJsSource = fs.readFileSync(path.join(ROOT, 'calculator.js'), 'utf8');

let passed = 0;
let failed = 0;

function assert(cond, msg) {
    if (cond) {
        passed++;
    } else {
        failed++;
        console.error(`[FAIL] ${msg}`);
    }
}

// Lightweight DOM element harness to exercise calculator.js without external npm packages
class MockClassList {
    constructor(el) {
        this.el = el;
        this.set = new Set();
    }
    add(...cls) { cls.forEach((c) => this.set.add(c)); }
    remove(...cls) { cls.forEach((c) => this.set.delete(c)); }
    toggle(c, force) {
        if (force === undefined) {
            if (this.set.has(c)) { this.set.delete(c); return false; }
            this.set.add(c); return true;
        }
        if (force) this.set.add(c); else this.set.delete(c);
        return Boolean(force);
    }
    contains(c) { return this.set.has(c); }
}

class MockElement {
    constructor(tagName, id) {
        this.tagName = String(tagName || 'DIV').toUpperCase();
        this.id = id || '';
        this.children = [];
        this.attributes = {};
        this.listeners = {};
        this.classList = new MockClassList(this);
        this.className = '';
        this.hidden = false;
        this.disabled = false;
        this.checked = false;
        this.value = '';
        this.type = '';
        this._text = '';
    }
    set textContent(v) {
        this._text = String(v == null ? '' : v);
        this.children = [];
    }
    get textContent() {
        if (this.children.length > 0) {
            return this.children.map((c) => c.textContent).join(' ');
        }
        return this._text;
    }
    appendChild(child) {
        this.children.push(child);
        return child;
    }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
    addEventListener(ev, fn) {
        if (!this.listeners[ev]) this.listeners[ev] = [];
        this.listeners[ev].push(fn);
    }
    dispatch(ev, extra) {
        const eventObj = Object.assign({ type: ev, target: this, preventDefault() {} }, extra || {});
        const fns = this.listeners[ev] || [];
        fns.forEach((fn) => fn.call(this, eventObj));
    }
    querySelectorAll(selector) {
        const res = [];
        const walk = (node) => {
            for (const ch of node.children) {
                if (selector.startsWith('.')) {
                    const cls = selector.slice(1);
                    if ((ch.className && ch.className.split(/\s+/).includes(cls)) || ch.classList.contains(cls)) {
                        res.push(ch);
                    }
                }
                walk(ch);
            }
        };
        walk(this);
        return res;
    }
    scrollIntoView() {}
    focus() {}
}

function createHarness() {
    const byId = new Map();
    const register = (id, tag = 'div') => {
        if (!byId.has(id)) byId.set(id, new MockElement(tag, id));
        return byId.get(id);
    };

    const allIds = [
        'calcApp', 'calcFallback', 'calcErrorMsg',
        'tabHouse', 'tabBike', 'housePanel', 'bikePanel',
        'houseLoadGrid', 'houseLoadHintText',
        'sharedVehicleWrap', 'toggleDedicated', 'toggleShared',
        'houseDensityGrid', 'houseDistanceSelect',
        'pickupFloorSelect', 'pickupLiftToggle', 'pickupLiftYes', 'pickupLiftNo', 'pickupLiftNA',
        'dropFloorSelect', 'dropLiftToggle', 'dropLiftYes', 'dropLiftNo', 'dropLiftNA',
        'truckNearGate', 'truckNarrowStreet', 'roadAccessHelper',
        'acEnableCheck', 'acControlsWrap', 'acModeDismantle', 'acModeFit',
        'acQtyVal', 'acQtyMinus', 'acQtyPlus', 'acQtyErr',
        'geyserWrap', 'geyserVal', 'geyserMinus', 'geyserPlus', 'geyserErr',
        'bikeClassGrid', 'bikeDistanceSelect', 'bikeAvailabilityNote',
        'inputDirtyBanner', 'calculateBtn', 'estimateCard',
        'estPendingWrap', 'estPendingTitle', 'estPendingDesc', 'estResultWrap',
        'estTitle', 'estRangeValue', 'estSubBadge', 'estRatesUpdated',
        'houseBreakdown', 'estCoreRange', 'estFloorFeeRow', 'estFloorFeeVal',
        'estAddonsList', 'estGrandTotal', 'houseFooterNotes', 'resultRoadAccessNote', 'resultPackingMaterialsText',
        'fewItemsModeNote', 'specialtyFurnitureNote',
        'houseNotesCol', 'houseNotesTitle', 'bikeNotesCol', 'bikeNotesTitle',
        'bikeBreakdown', 'bikeEstNote',
        'whatsappQuoteBtn', 'whatsappNotesBtn', 'callQuoteBtn', 'modalQuoteBtn',
        'calcBackToTop', 'modalQuoteForm', 'modal-notes'
    ];
    allIds.forEach((id) => {
        const tag = id.endsWith('Select') ? 'select' : (id.endsWith('Btn') ? 'button' : 'div');
        register(id, tag);
    });

    const docListeners = {};
    const documentMock = {
        readyState: 'complete',
        activeElement: null,
        getElementById: (id) => byId.get(id) || null,
        createElement: (tag) => new MockElement(tag, ''),
        querySelectorAll: () => [],
        addEventListener: (ev, fn) => {
            if (!docListeners[ev]) docListeners[ev] = [];
            docListeners[ev].push(fn);
        }
    };

    const windowMock = {
        location: { protocol: 'file:' },
        innerWidth: 1024,
        innerHeight: 768,
        scrollY: 0,
        UltraProCalcCore: calcCore,
        openQuoteModal: () => {},
        addEventListener: () => {},
        scrollTo: () => {}
    };

    let mockNow = 1700000000000;
    const MockDate = function (...args) {
        return args.length ? new Date(...args) : new Date(mockNow);
    };
    MockDate.now = () => mockNow;

    const sandbox = {
        window: windowMock,
        document: documentMock,
        console,
        Date: MockDate,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        JSON,
        WeakMap,
        encodeURIComponent,
        parseInt,
        setTimeout: (fn) => { fn(); return 1; },
        clearTimeout: () => {}
    };

    vm.createContext(sandbox);
    vm.runInContext(calcJsSource, sandbox);

    return {
        byId,
        selectLoad: (loadId) => {
            const pills = byId.get('houseLoadGrid').querySelectorAll('.calc-option-pill');
            const target = pills.find((p) => p.getAttribute('data-load') === loadId);
            if (!target) throw new Error(`Load button not found: ${loadId}`);
            target.dispatch('click');
        },
        selectFloor: (which, floor, hasLift) => {
            const sel = byId.get(which === 'pickup' ? 'pickupFloorSelect' : 'dropFloorSelect');
            sel.value = String(floor);
            sel.dispatch('change');
            if (floor > 0) {
                const btn = byId.get(which === 'pickup' ? (hasLift ? 'pickupLiftYes' : 'pickupLiftNo') : (hasLift ? 'dropLiftYes' : 'dropLiftNo'));
                btn.dispatch('click');
            }
        },
        calculate: () => {
            byId.get('calculateBtn').dispatch('click');
        },
        openCompactModal: () => {
            mockNow += 3000;
            byId.get('modalQuoteBtn').dispatch('click');
        }
    };
}

// ---------- RUN UI TESTS ----------
const ui = createHarness();

// Test 1: 2 BHK, 3F + 3F No-Lift => 6 combined non-lift floors -> 6 * 500 (₹3,000) + 1,500 crew support = ₹4,500
ui.selectLoad('2bhk');
ui.selectFloor('pickup', 3, false);
ui.selectFloor('drop', 3, false);
ui.calculate();
ui.openCompactModal();

const expected3Plus3 = calcCore.calculateHouseEstimate(pricing, {
    load: '2bhk', houseDistance: '0_10', density: 'standard',
    pickupFloor: 3, pickupLift: false, dropFloor: 3, dropLift: false
});
assert(expected3Plus3.nlFee === 4500, `Core 2BHK 3F+3F no-lift fee is ₹4,500 (₹3,000 + ₹1,500 crew support), got ${expected3Plus3.nlFee}`);

const floorRow = ui.byId.get('estFloorFeeRow');
const floorVal = ui.byId.get('estFloorFeeVal');
const waHref1 = decodeURIComponent(ui.byId.get('whatsappQuoteBtn').getAttribute('href') || '');
const compactSummary1 = ui.byId.get('modal-notes').value;

assert(floorRow.hidden === false, 'UI result card shows Floor / Lift Handling row for 3F+3F no-lift');
assert(floorVal.textContent.includes('₹4,500'), `UI result card shows ₹4,500 floor/lift handling (got "${floorVal.textContent}")`);
assert(waHref1.includes('Floor / Lift Handling: ₹4,500'), `WhatsApp message includes Floor / Lift Handling: ₹4,500 (got "${waHref1}")`);
assert(compactSummary1.includes('Floor/Lift ₹4,500') && compactSummary1.length <= 240, `Compact form summary includes Floor/Lift ₹4,500 within 240 chars (got "${compactSummary1}")`);

// Test 2: 2 BHK, Lift 4F + 4F => 8 combined lift floors -> min((8 - 4) * 500, 2000) = ₹2,000
ui.selectFloor('pickup', 4, true);
ui.selectFloor('drop', 4, true);
ui.calculate();
ui.openCompactModal();

const waHref2 = decodeURIComponent(ui.byId.get('whatsappQuoteBtn').getAttribute('href') || '');
const compactSummary2 = ui.byId.get('modal-notes').value;

assert(floorRow.hidden === false, 'UI result card shows Floor / Lift Handling row for Lift 4F+4F');
assert(floorVal.textContent.includes('₹2,000'), `UI result card shows ₹2,000 for Lift 4F+4F (got "${floorVal.textContent}")`);
assert(waHref2.includes('Floor / Lift Handling: ₹2,000'), `WhatsApp message includes Floor / Lift Handling: ₹2,000`);
assert(compactSummary2.includes('Floor/Lift ₹2,000') && compactSummary2.length <= 240, `Compact form summary includes Floor/Lift ₹2,000 within 240 chars`);

// Test 3: Ground floor (0 + 0) hides floor/lift row and omits fee line from WhatsApp/compact summary
ui.selectFloor('pickup', 0, false);
ui.selectFloor('drop', 0, false);
ui.calculate();
ui.openCompactModal();

const waHref3 = decodeURIComponent(ui.byId.get('whatsappQuoteBtn').getAttribute('href') || '');
const compactSummary3 = ui.byId.get('modal-notes').value;

assert(floorRow.hidden === true, 'UI result card hides Floor / Lift Handling row when ground-to-ground (₹0)');
assert(!waHref3.includes('Floor / Lift Handling:'), 'WhatsApp message omits Floor / Lift Handling line when fee is ₹0');
assert(!compactSummary3.includes('Floor/Lift'), 'Compact form summary omits Floor/Lift rupee suffix when fee is ₹0');

// Test 4: Bike tab tier labels in DOM (Task 1 verification in UI)
const bikePills = ui.byId.get('bikeClassGrid').querySelectorAll('.calc-option-pill');
const bikeLabels = bikePills.map((b) => b.textContent.replace(/\s+/g, ' ').trim());
assert(bikeLabels.includes('Scooty / Gearless (Up to 125cc)'), 'Bike UI has Scooty / Gearless (Up to 125cc)');
assert(bikeLabels.includes('Standard Bike (126cc – 250cc)'), 'Bike UI has Standard Bike (126cc – 250cc)');
assert(bikeLabels.includes('Heavy Bike (251cc+ / Royal Enfield / Cruiser)'), 'Bike UI has Heavy Bike (251cc+ / Royal Enfield / Cruiser)');

ui.byId.get('tabBike').dispatch('click');
const heavyBtn = bikePills.find((b) => b.getAttribute('data-bike-class') === 'heavy_bike_350');
heavyBtn.dispatch('click');
ui.calculate();
assert(ui.byId.get('estRangeValue').textContent === 'Est. ₹6,500', `Heavy Bike (251cc+) 0-400 km shows Est. ₹6,500 (got "${ui.byId.get('estRangeValue').textContent}")`);

console.log(`[test-calc-ui.js] Checks passed: ${passed}, failed: ${failed}`);
if (failed > 0) process.exit(1);
