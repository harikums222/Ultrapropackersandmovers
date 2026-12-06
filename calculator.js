(function () {
    'use strict';

    const CONFIG_URL = 'data/pricing-config.json';
    const CALC_DEBOUNCE_MS = 100;
    /* AUTO:FALLBACK-START */
    const FALLBACK_CONFIG = {
      "meta": {
        "version": "1.1.0",
        "last_updated": "2026-12-03",
        "currency": "INR",
        "whatsapp_number": "916382837690",
        "phone_display": "+91 63828 37690",
        "changelog_note": "v1.1.0: Fixed 1rk 51_100 min to match 1bhk (13000), updated Standard Bike label to 126cc-250cc, updated lift access rule to lift_extra_per_floor (500 per floor above 4, capped at 2000)."
      },
      "adjustments": {
        "house_adjustment_pct": 0,
        "bike_adjustment_pct": 0,
        "house_round_step": 500,
        "bike_round_step": 100,
        "min_display_spread": 500,
        "few_items_shared_multiplier": 0.5
      },
      "house": {
        "loads": [
          {
            "id": "few_items",
            "label": "Few Items Only",
            "hint": "Selected furniture, appliances or a few cartons. Ideal for partial household shifting."
          },
          {
            "id": "1rk",
            "label": "1 RK / Studio",
            "hint": "Small household - bed, mattress, fridge, TV, etc and 5–8 carton box (2-3 Crew team)"
          },
          {
            "id": "1bhk",
            "label": "1 BHK",
            "hint": "Up to ~12 cartons box of things + 5 Jute bags, 1 bedroom + hall + kitchen (3–4 crew team)"
          },
          {
            "id": "2bhk",
            "label": "2 BHK",
            "hint": "Up to ~20 cartons box of things + 10 jute bags, 2 bedrooms + appliances (4–5 crew team)"
          },
          {
            "id": "3bhk",
            "label": "3 BHK",
            "hint": "Up to ~30 cartons box of things + 15 jute bags, full family home (4–6 crew team)"
          },
          {
            "id": "4bhk",
            "label": "4 BHK / Villa",
            "hint": "Up to ~50 cartons box of things + 25 jute bags, large home/villa (5–7 crew team)"
          }
        ],
        "distances": [
          {
            "id": "0_10",
            "label": "0–10 km (Local shifting)"
          },
          {
            "id": "11_25",
            "label": "11–25 km (Within city)"
          },
          {
            "id": "26_50",
            "label": "26–50 km (Within / Near City)"
          },
          {
            "id": "51_100",
            "label": "51–100 km (Intercity)"
          },
          {
            "id": "101_250",
            "label": "101–250 km (Intercity)"
          },
          {
            "id": "251_500",
            "label": "251–500 km (Intercity)"
          },
          {
            "id": "501_1000",
            "label": "501–1000 km (Intercity / Inter State)"
          },
          {
            "id": "1001_1500",
            "label": "1001–1500 km (Interstate/ Pan India)"
          },
          {
            "id": "1501_2000",
            "label": "1501–2000+ km (Pan India)"
          }
        ],
        "densities": [
          {
            "id": "light",
            "label": "Light",
            "hint": "Minimal furniture, bachelor or compact home"
          },
          {
            "id": "standard",
            "label": "Standard",
            "hint": "Typical family household items (Default)"
          },
          {
            "id": "heavy",
            "label": "Heavy",
            "hint": "Full rooms, bulky furniture & extra cartons boxes of things"
          }
        ],
        "rates": {
          "few_items": {
            "0_10": {
              "min": 3500,
              "quote": 4000,
              "max": 5500
            },
            "11_25": {
              "min": 6000,
              "quote": 7000,
              "max": 8500
            },
            "26_50": {
              "min": 8000,
              "quote": 9500,
              "max": 11000
            },
            "51_100": {
              "min": 10500,
              "quote": 12000,
              "max": 15000
            },
            "101_250": {
              "min": 15000,
              "quote": 18000,
              "max": 20000
            },
            "251_500": {
              "min": 20000,
              "quote": 22000,
              "max": 25000
            },
            "501_1000": {
              "min": 32000,
              "quote": 35000,
              "max": 40000
            },
            "1001_1500": {
              "min": 42000,
              "quote": 45000,
              "max": 55000
            },
            "1501_2000": {
              "min": 51000,
              "quote": 55000,
              "max": 65000
            }
          },
          "1rk": {
            "0_10": {
              "min": 6000,
              "quote": 6500,
              "max": 8000
            },
            "11_25": {
              "min": 7500,
              "quote": 8000,
              "max": 9500
            },
            "26_50": {
              "min": 9500,
              "quote": 10000,
              "max": 12000
            },
            "51_100": {
              "min": 13000,
              "quote": 15000,
              "max": 17000
            },
            "101_250": {
              "min": 16500,
              "quote": 18000,
              "max": 21000
            },
            "251_500": {
              "min": 22000,
              "quote": 24000,
              "max": 26000
            },
            "501_1000": {
              "min": 33000,
              "quote": 35000,
              "max": 40000
            },
            "1001_1500": {
              "min": 48000,
              "quote": 50000,
              "max": 60000
            },
            "1501_2000": {
              "min": 65000,
              "quote": 70000,
              "max": 78000
            }
          },
          "1bhk": {
            "0_10": {
              "min": 7000,
              "quote": 8000,
              "max": 10000
            },
            "11_25": {
              "min": 8500,
              "quote": 10000,
              "max": 12000
            },
            "26_50": {
              "min": 10500,
              "quote": 12000,
              "max": 14000
            },
            "51_100": {
              "min": 13000,
              "quote": 15000,
              "max": 17000
            },
            "101_250": {
              "min": 19000,
              "quote": 21000,
              "max": 25000
            },
            "251_500": {
              "min": 22000,
              "quote": 25000,
              "max": 28000
            },
            "501_1000": {
              "min": 37000,
              "quote": 40000,
              "max": 45000
            },
            "1001_1500": {
              "min": 55000,
              "quote": 60000,
              "max": 70000
            },
            "1501_2000": {
              "min": 70000,
              "quote": 75000,
              "max": 85000
            }
          },
          "2bhk": {
            "0_10": {
              "min": 13500,
              "quote": 15000,
              "max": 18000
            },
            "11_25": {
              "min": 16000,
              "quote": 18000,
              "max": 20000
            },
            "26_50": {
              "min": 20000,
              "quote": 22000,
              "max": 25000
            },
            "51_100": {
              "min": 25000,
              "quote": 27000,
              "max": 30000
            },
            "101_250": {
              "min": 33000,
              "quote": 35000,
              "max": 40000
            },
            "251_500": {
              "min": 38000,
              "quote": 41000,
              "max": 45000
            },
            "501_1000": {
              "min": 55000,
              "quote": 60000,
              "max": 70000
            },
            "1001_1500": {
              "min": 80000,
              "quote": 85000,
              "max": 95000
            },
            "1501_2000": {
              "min": 93000,
              "quote": 100000,
              "max": 115000
            }
          },
          "3bhk": {
            "0_10": {
              "min": 15500,
              "quote": 17000,
              "max": 20000
            },
            "11_25": {
              "min": 18500,
              "quote": 20000,
              "max": 24000
            },
            "26_50": {
              "min": 23000,
              "quote": 25000,
              "max": 29000
            },
            "51_100": {
              "min": 32000,
              "quote": 35000,
              "max": 40000
            },
            "101_250": {
              "min": 39000,
              "quote": 42000,
              "max": 45000
            },
            "251_500": {
              "min": 45000,
              "quote": 48000,
              "max": 55000
            },
            "501_1000": {
              "min": 57000,
              "quote": 65000,
              "max": 75000
            },
            "1001_1500": {
              "min": 85000,
              "quote": 90000,
              "max": 100000
            },
            "1501_2000": {
              "min": 110000,
              "quote": 120000,
              "max": 135000
            }
          },
          "4bhk": {
            "0_10": {
              "min": 18000,
              "quote": 20000,
              "max": 25000
            },
            "11_25": {
              "min": 22000,
              "quote": 25000,
              "max": 30000
            },
            "26_50": {
              "min": 31000,
              "quote": 35000,
              "max": 40000
            },
            "51_100": {
              "min": 42000,
              "quote": 45000,
              "max": 50000
            },
            "101_250": {
              "min": 52000,
              "quote": 55000,
              "max": 60000
            },
            "251_500": {
              "min": 61000,
              "quote": 65000,
              "max": 75000
            },
            "501_1000": {
              "min": 80000,
              "quote": 85000,
              "max": 100000
            },
            "1001_1500": {
              "min": 92000,
              "quote": 100000,
              "max": 120000
            },
            "1501_2000": {
              "min": 115000,
              "quote": 125000,
              "max": 140000
            }
          }
        },
        "access_rules": {
          "no_lift_per_floor_standard": 500,
          "no_lift_standard_loads": [
            "few_items",
            "1rk",
            "1bhk",
            "2bhk"
          ],
          "no_lift_extra_crew_threshold_floors": 5,
          "no_lift_extra_crew_fee": 1500,
          "no_lift_per_floor_large": 1000,
          "no_lift_large_loads": [
            "3bhk",
            "4bhk"
          ],
          "lift_free_combined_floors": 4,
          "lift_extra_per_floor": 500,
          "lift_max_fee": 2000,
          "big_furniture_fee": 2000
        }
      },
      "bike": {
        "classes": [
          {
            "id": "scooty",
            "label": "Scooty / Gearless (Up to 125cc)"
          },
          {
            "id": "bike_150_250",
            "label": "Standard Bike (126cc – 250cc)"
          },
          {
            "id": "heavy_bike_350",
            "note": "Covers 251cc and above (heavy bikes, Royal Enfield & cruisers). Internal ID kept for compatibility.",
            "label": "Heavy Bike (251cc+ / Royal Enfield / Cruiser)"
          }
        ],
        "distances": [
          {
            "id": "0_400",
            "label": "Up to 400 km (Bangalore / Trichy / Tirupati)",
            "availability_note": false
          },
          {
            "id": "401_600",
            "label": "401 – 600 km (Madurai / Coimbatore)",
            "availability_note": false
          },
          {
            "id": "601_1000",
            "label": "601 – 1000 km (Hyderabad / Kochi)",
            "availability_note": true
          },
          {
            "id": "1001_2000",
            "label": "1001 – 2000 km (Mumbai / Pune / Delhi / Kolkata)",
            "availability_note": true
          }
        ],
        "rates": {
          "scooty": {
            "0_400": 4000,
            "401_600": 5500,
            "601_1000": 7000,
            "1001_2000": 12000
          },
          "bike_150_250": {
            "0_400": 5000,
            "401_600": 6500,
            "601_1000": 8000,
            "1001_2000": 15000
          },
          "heavy_bike_350": {
            "0_400": 6500,
            "401_600": 8000,
            "601_1000": 9500,
            "1001_2000": 17000
          }
        }
      },
      "addons": {
        "ac_dismantle_only": {
          "label": "AC Dismantle Only",
          "max_qty": 15,
          "tiers": [
            0,
            900,
            1600,
            2300
          ],
          "extra_unit_from_4th": 500
        },
        "ac_dismantle_fit": {
          "label": "AC Dismantle + Re-Fitting",
          "max_qty": 15,
          "single_unit": 2200,
          "multi_unit_each": 1900
        },
        "geyser_refit": {
          "label": "Geyser Re-Fitting (Available with AC Fitting)",
          "max_qty": 4,
          "unit_price": 300,
          "requires_ac_fit": true
        }
      },
      "constraints": {
        "max_floor": 20,
        "whatsapp_cooldown_ms": 2000,
        "ga4_debounce_ms": 1500
      }
    };
    /* AUTO:FALLBACK-END */

    /* AUTO:SITE_FACTS-START */
    const FALLBACK_SITE_FACTS = {
      "hours_display": "7 AM – 9 PM",
      "analytics": {
        "ga4_measurement_id": "GT-NGJVRWC5",
        "gads_id": "AW-17847560693",
        "gads_labels": {
          "whatsapp_click": "TODO_OWNER",
          "call_click": "TODO_OWNER",
          "form_submit": "TODO_OWNER"
        }
      },
      "packing": {
        "house": "3-layer packing materials (carton boxes, bubble wrap, stretch film) plus packing tape",
        "bike": "3-layer protection (foam sheet, bubble wrap, corrugated roll) sealed with waterproof stretch film"
      }
    };
    /* AUTO:SITE_FACTS-END */

    const calcCore = window.UltraProCalcCore || null;
    let config = null;
    let calcTimer = null;
    let ga4Timer = null;
    let hasCalculated = false;
    let isDirty = false;
    let calcStartedFired = false;
    let currentCalcRef = '';

    function generateCalcRef() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
        let suffix = '';
        for (let i = 0; i < 4; i++) {
            suffix += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return 'CALC-' + y + m + day + '-' + suffix;
    }

    const state = {
        service: 'house', // 'house' | 'bike'
        // House state
        load: '1bhk',
        sharedVehicle: false,
        density: 'standard',
        houseDistance: '0_10',
        pickupFloor: 0,
        pickupLift: false,
        dropFloor: 0,
        dropLift: false,
        truckAccess: 'near_gate', // 'near_gate' | 'narrow_street'
        acEnabled: false,
        acMode: 'dismantle', // 'dismantle' | 'fit'
        acQty: 1,
        geyserFit: 0,
        // Bike state
        bikeClass: 'bike_150_250',
        bikeDistance: '0_400'
    };

    const ctaCooldowns = new WeakMap();
    const els = {};

    function cacheDom() {
        const ids = [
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
            'calcBackToTop',
            'modalQuoteForm'
        ];
        ids.forEach(function (id) {
            els[id] = document.getElementById(id);
        });
    }

    function formatINR(num) {
        return calcCore ? calcCore.formatINR(num) : ('\u20B9' + Math.round(num).toLocaleString('en-IN'));
    }

    function roundStep(val, step) {
        return calcCore ? calcCore.roundStep(val, step) : Math.round(val / step) * step;
    }

    function trackEvent(name, params) {
        if (typeof window.gtag === 'function') {
            try {
                window.gtag('event', name, params || {});
            } catch (_) {
                // Ignore analytics errors
            }
        }
    }

    function getCalcEventParams(result) {
        const res = result || (state.service === 'house' ? calculateHouse() : calculateBike());
        return {
            service_type: state.service,
            load_size: state.service === 'house' ? res.loadKey : res.clsKey,
            distance_slab: res.distKey,
            est_low: state.service === 'house' ? res.grandLow : res.est,
            est_high: state.service === 'house' ? res.grandHigh : res.est,
            ref: currentCalcRef || generateCalcRef()
        };
    }

    function trackCalcStarted() {
        if (calcStartedFired) return;
        calcStartedFired = true;
        trackEvent('calc_started', { service_type: state.service });
    }

    function fireGadsConversion(actionKey) {
        const labels = (FALLBACK_SITE_FACTS && FALLBACK_SITE_FACTS.analytics && FALLBACK_SITE_FACTS.analytics.gads_labels) || {};
        const gadsId = (FALLBACK_SITE_FACTS && FALLBACK_SITE_FACTS.analytics && FALLBACK_SITE_FACTS.analytics.gads_id) || 'AW-17847560693';
        const label = labels[actionKey];
        // TODO_OWNER: Replace placeholder "TODO_OWNER" in data/site-facts.json analytics.gads_labels with real Google Ads conversion labels.
        if (!label || label.indexOf('TODO_OWNER') !== -1 || typeof window.gtag !== 'function') return;
        try {
            window.gtag('event', 'conversion', { send_to: gadsId + '/' + label });
        } catch (_) {
            // Ignore conversion tracking errors
        }
    }

    function isCoolingDown(el, ms) {
        const now = Date.now();
        const until = ctaCooldowns.get(el) || 0;
        if (now < until) return true;
        ctaCooldowns.set(el, now + ms);
        return false;
    }

    function showErrorBanner(msg) {
        if (els.calcApp) els.calcApp.hidden = true;
        if (els.calcFallback) els.calcFallback.hidden = false;
        if (els.calcErrorMsg && msg) els.calcErrorMsg.textContent = msg;
    }

    function validateConfig(data) {
        if (calcCore) return calcCore.validateConfig(data);
        if (!data || typeof data !== 'object') return false;
        if (!data.meta || !data.adjustments || !data.house || !data.bike || !data.addons || !data.constraints) return false;
        if (!Array.isArray(data.house.loads) || !Array.isArray(data.house.distances) || !Array.isArray(data.house.densities)) return false;
        if (!data.house.rates || !data.house.access_rules) return false;
        if (typeof data.house.access_rules.lift_extra_per_floor !== 'number') return false;
        if (!Array.isArray(data.bike.classes) || !Array.isArray(data.bike.distances) || !data.bike.rates) return false;
        return true;
    }

    function validateIntegerInput(raw, min, max, errEl) {
        if (errEl) errEl.textContent = '';
        const str = String(raw).trim();
        if (!/^\d+$/.test(str)) {
            if (errEl) errEl.textContent = 'Enter a whole number between ' + min + ' and ' + max + '.';
            return min;
        }
        const num = parseInt(str, 10);
        if (Number.isNaN(num) || num < min || num > max) {
            if (errEl) errEl.textContent = 'Allowed range is ' + min + ' to ' + max + '.';
            return Math.max(min, Math.min(max, Number.isNaN(num) ? min : num));
        }
        return num;
    }

    function createTickEl() {
        const span = document.createElement('span');
        span.className = 'calc-tick';
        const icon = document.createElement('i');
        icon.className = 'fas fa-check';
        span.appendChild(icon);
        return span;
    }

    function buildFloorOptions(selectEl) {
        if (!selectEl) return;
        const maxDropdownFloor = 6;
        selectEl.textContent = '';
        for (let i = 0; i <= maxDropdownFloor; i++) {
            const opt = document.createElement('option');
            opt.value = String(i);
            if (i === 0) opt.textContent = 'Ground Floor (0)';
            else if (i === 1) opt.textContent = '1st Floor';
            else if (i === 2) opt.textContent = '2nd Floor';
            else if (i === 3) opt.textContent = '3rd Floor';
            else if (i === 4) opt.textContent = '4th Floor';
            else if (i === 5) opt.textContent = '5th Floor';
            else opt.textContent = '6+ Floors';
            selectEl.appendChild(opt);
        }
        selectEl.value = '0';
    }

    function updateLiftControls() {
        if (els.pickupLiftToggle && els.pickupLiftNA) {
            const isGroundPickup = state.pickupFloor === 0;
            els.pickupLiftToggle.hidden = isGroundPickup;
            els.pickupLiftNA.hidden = !isGroundPickup;
        }
        if (els.dropLiftToggle && els.dropLiftNA) {
            const isGroundDrop = state.dropFloor === 0;
            els.dropLiftToggle.hidden = isGroundDrop;
            els.dropLiftNA.hidden = !isGroundDrop;
        }
    }

    function markDirty() {
        trackCalcStarted();
        if (!hasCalculated) return;
        isDirty = true;
        if (els.inputDirtyBanner) els.inputDirtyBanner.hidden = false;
        if (els.estResultWrap) els.estResultWrap.hidden = true;
        if (els.estPendingWrap) els.estPendingWrap.hidden = false;
        if (els.estPendingTitle) els.estPendingTitle.textContent = 'Inputs Changed';
        if (els.estPendingDesc) {
            els.estPendingDesc.textContent = 'Click "Check Ultra Pro moving cost" again to see your updated estimate.';
        }
    }

    function renderHouseInputs() {
        if (els.houseLoadGrid) {
            els.houseLoadGrid.textContent = '';
            config.house.loads.forEach(function (item) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'calc-option-pill' + (state.load === item.id ? ' is-selected' : '');
                btn.setAttribute('data-load', item.id);
                btn.setAttribute('aria-pressed', state.load === item.id ? 'true' : 'false');

                const titleSpan = document.createElement('span');
                titleSpan.className = 'calc-option-title';
                titleSpan.textContent = item.label;

                btn.appendChild(titleSpan);
                btn.appendChild(createTickEl());

                btn.addEventListener('focus', function () {
                    if (els.houseLoadHintText) els.houseLoadHintText.textContent = item.hint;
                });
                btn.addEventListener('blur', function () {
                    updateHouseLoadUI();
                });

                btn.addEventListener('click', function () {
                    state.load = item.id;
                    if (state.load !== 'few_items') {
                        state.sharedVehicle = false;
                    }
                    updateHouseLoadUI();
                    markDirty();
                });

                els.houseLoadGrid.appendChild(btn);
            });
        }

        if (els.houseDensityGrid) {
            const densityUiLabels = {
                light: 'Compact',
                standard: 'Regular Home',
                heavy: 'Fully Furnished'
            };
            els.houseDensityGrid.textContent = '';
            config.house.densities.forEach(function (d) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'calc-seg-btn' + (state.density === d.id ? ' is-selected' : '');
                btn.setAttribute('data-density', d.id);
                btn.setAttribute('aria-pressed', state.density === d.id ? 'true' : 'false');

                btn.appendChild(createTickEl());
                const lbl = document.createElement('span');
                lbl.textContent = densityUiLabels[d.id] || d.label;
                btn.appendChild(lbl);

                btn.addEventListener('click', function () {
                    state.density = d.id;
                    updateHouseDensityUI();
                    markDirty();
                });

                els.houseDensityGrid.appendChild(btn);
            });
        }

        if (els.houseDistanceSelect) {
            els.houseDistanceSelect.textContent = '';
            config.house.distances.forEach(function (dist) {
                const opt = document.createElement('option');
                opt.value = dist.id;
                opt.textContent = dist.label;
                els.houseDistanceSelect.appendChild(opt);
            });
            els.houseDistanceSelect.value = state.houseDistance;
        }

        buildFloorOptions(els.pickupFloorSelect);
        buildFloorOptions(els.dropFloorSelect);
    }

    function renderBikeInputs() {
        if (els.bikeClassGrid) {
            els.bikeClassGrid.textContent = '';
            config.bike.classes.forEach(function (cls) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'calc-option-pill' + (state.bikeClass === cls.id ? ' is-selected' : '');
                btn.setAttribute('data-bike-class', cls.id);
                btn.setAttribute('aria-pressed', state.bikeClass === cls.id ? 'true' : 'false');

                const titleSpan = document.createElement('span');
                titleSpan.className = 'calc-option-title';
                titleSpan.textContent = cls.label;

                btn.appendChild(titleSpan);
                btn.appendChild(createTickEl());

                btn.addEventListener('click', function () {
                    state.bikeClass = cls.id;
                    updateBikeClassUI();
                    markDirty();
                });

                els.bikeClassGrid.appendChild(btn);
            });
        }

        if (els.bikeDistanceSelect) {
            els.bikeDistanceSelect.textContent = '';
            config.bike.distances.forEach(function (dist) {
                const opt = document.createElement('option');
                opt.value = dist.id;
                opt.textContent = dist.label;
                els.bikeDistanceSelect.appendChild(opt);
            });
            els.bikeDistanceSelect.value = state.bikeDistance;
        }
    }

    function updateHouseLoadUI() {
        if (els.houseLoadGrid) {
            const btns = els.houseLoadGrid.querySelectorAll('.calc-option-pill');
            btns.forEach(function (b) {
                const active = b.getAttribute('data-load') === state.load;
                b.classList.toggle('is-selected', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        }
        if (els.houseLoadHintText && config) {
            const found = config.house.loads.find(function (l) { return l.id === state.load; });
            els.houseLoadHintText.textContent = found ? found.hint : '';
        }
        if (els.sharedVehicleWrap) {
            els.sharedVehicleWrap.hidden = state.load !== 'few_items';
        }
        if (els.toggleDedicated && els.toggleShared) {
            els.toggleDedicated.classList.toggle('is-selected', !state.sharedVehicle);
            els.toggleShared.classList.toggle('is-selected', state.sharedVehicle);
        }
    }

    function updateHouseDensityUI() {
        if (!els.houseDensityGrid) return;
        const btns = els.houseDensityGrid.querySelectorAll('.calc-seg-btn');
        btns.forEach(function (b) {
            const active = b.getAttribute('data-density') === state.density;
            b.classList.toggle('is-selected', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    function updateBikeClassUI() {
        if (!els.bikeClassGrid) return;
        const btns = els.bikeClassGrid.querySelectorAll('.calc-option-pill');
        btns.forEach(function (b) {
            const active = b.getAttribute('data-bike-class') === state.bikeClass;
            b.classList.toggle('is-selected', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    function updateAcAndGeyserUI() {
        if (els.acControlsWrap) {
            els.acControlsWrap.hidden = !state.acEnabled;
        }
        if (els.acModeDismantle && els.acModeFit) {
            els.acModeDismantle.classList.toggle('is-selected', state.acMode === 'dismantle');
            els.acModeFit.classList.toggle('is-selected', state.acMode === 'fit');
        }
        if (els.acQtyVal) {
            els.acQtyVal.textContent = String(state.acQty);
        }
        if (!state.acEnabled || state.acMode !== 'fit') {
            if (els.geyserWrap) els.geyserWrap.hidden = true;
            state.geyserFit = 0;
            if (els.geyserVal) els.geyserVal.textContent = '0';
        } else {
            if (els.geyserWrap) els.geyserWrap.hidden = false;
        }
    }

    function calculateHouse() {
        if (calcCore) {
            return calcCore.calculateHouseEstimate(config, state);
        }
        return null;
    }

    function calculateBike() {
        if (calcCore) {
            const res = calcCore.calculateBikeEstimate(config, state);
            return {
                service: 'bike',
                clsKey: res.clsKey,
                distKey: res.distKey,
                est: res.est,
                availabilityNote: Boolean(res.distObj && res.distObj.availability_note)
            };
        }
        return null;
    }

    function getLabel(list, id) {
        const found = list.find(function (x) { return x.id === id; });
        return found ? found.label : id;
    }

    function appendSummaryRow(container, label, val) {
        const row = document.createElement('div');
        row.className = 'calc-summary-row';
        const k = document.createElement('span');
        k.textContent = label;
        const v = document.createElement('span');
        v.textContent = val;
        row.appendChild(k);
        row.appendChild(v);
        container.appendChild(row);
    }

    function renderEstimate() {
        if (!config) return;
        let result;

        if (els.inputDirtyBanner) els.inputDirtyBanner.hidden = true;
        if (els.estPendingWrap) els.estPendingWrap.hidden = true;
        if (els.estResultWrap) els.estResultWrap.hidden = false;
        if (els.estRatesUpdated && config.meta) {
            els.estRatesUpdated.textContent = 'Rates last updated ' + config.meta.last_updated + ' (v' + config.meta.version + ')';
        }

        if (state.service === 'house') {
            result = calculateHouse();
            if (els.houseBreakdown) els.houseBreakdown.hidden = false;
            if (els.houseFooterNotes) els.houseFooterNotes.hidden = false;
            if (els.houseNotesCol) els.houseNotesCol.hidden = false;
            if (els.bikeBreakdown) els.bikeBreakdown.hidden = true;
            if (els.bikeNotesCol) els.bikeNotesCol.hidden = true;

            const rangeText = formatINR(result.grandLow) + ' – ' + formatINR(result.grandHigh);
            if (els.estTitle) els.estTitle.textContent = 'Estimated Moving Cost';
            if (els.estRangeValue) els.estRangeValue.textContent = rangeText;
            if (els.estSubBadge) {
                els.estSubBadge.textContent = result.isShared
                    ? 'Shared Load (-50% Applied) • Locked-In Quote'
                    : '100% Locked-In Quote';
            }

            if (els.estCoreRange) {
                els.estCoreRange.textContent = formatINR(result.coreLow) + ' – ' + formatINR(result.coreHigh);
            }
            if (els.estFloorFeeRow && els.estFloorFeeVal) {
                if (result.accessFee > 0) {
                    els.estFloorFeeRow.hidden = false;
                    els.estFloorFeeVal.textContent = 'Includes ' + formatINR(result.accessFee) + ' floor/lift handling';
                } else {
                    els.estFloorFeeRow.hidden = true;
                }
            }

            if (els.estAddonsList) {
                els.estAddonsList.textContent = '';
                if (result.addonsTotal === 0) {
                    const row = document.createElement('div');
                    row.className = 'calc-summary-row calc-muted';
                    const k = document.createElement('span');
                    k.textContent = 'Optional Add-ons';
                    const v = document.createElement('span');
                    v.textContent = 'None selected (' + formatINR(0) + ')';
                    row.appendChild(k);
                    row.appendChild(v);
                    els.estAddonsList.appendChild(row);
                } else {
                    if (result.acDisQty > 0) {
                        appendSummaryRow(els.estAddonsList, 'AC Dismantle Only (' + result.acDisQty + ')', formatINR(result.acDisFee));
                    }
                    if (result.acFitQty > 0) {
                        appendSummaryRow(els.estAddonsList, 'AC Dismantle + Re-Fitting (' + result.acFitQty + ')', formatINR(result.acFitFee));
                    }
                    if (result.geyserQty > 0) {
                        appendSummaryRow(els.estAddonsList, 'Geyser Re-Fitting (' + result.geyserQty + ')', formatINR(result.geyserFee));
                    }
                }
            }

            if (els.estGrandTotal) els.estGrandTotal.textContent = rangeText;
            if (els.houseNotesTitle) {
                const densityLabels = { light: 'Compact', standard: 'Regular Home', heavy: 'Fully Furnished' };
                els.houseNotesTitle.textContent = getLabel(config.house.loads, result.loadKey) + ' (' + (densityLabels[state.density] || 'Regular Home') + ') — What\'s Included';
            }
            if (els.resultRoadAccessNote) {
                els.resultRoadAccessNote.textContent = state.truckAccess === 'narrow_street'
                    ? '• Narrow Street (>50–100m): Long carry / shuttle access is ₹0 in automated estimate — confirm with our team on WhatsApp.'
                    : '• Direct Gate Access: Standard loading at building gate (₹0 extra).';
            }
            if (els.resultPackingMaterialsText) {
                const packingAllowanceMap = {
                    few_items: 'Up to 5 cartons, protective bubble wrap, cushioning materials, packing tape and stretch film as required.',
                    '1rk': 'Up to 8 cartons, protective bubble wrap, cushioning materials, packing tape and stretch film as required.',
                    '1bhk': 'Up to 12 cartons + 5 Jute bags, protective bubble wrap, cushioning materials, packing tape and stretch film as required.',
                    '2bhk': 'Up to 20 cartons + 10 Jute bags, protective bubble wrap, cushioning materials, packing tape and stretch film as required.',
                    '3bhk': 'Up to 30 cartons + 15 Jute bags, protective bubble wrap, cushioning materials, packing tape and stretch film as required.',
                    '4bhk': 'Up to 50 cartons + 25 Jute bags, protective bubble wrap, cushioning materials, packing tape and stretch film as required.'
                };
                els.resultPackingMaterialsText.textContent = packingAllowanceMap[result.loadKey] || packingAllowanceMap['1bhk'];
            }
            const isFewItems = result.loadKey === 'few_items';
            document.querySelectorAll('.full-home-only-item').forEach(function (el) {
                el.hidden = isFewItems;
            });
            document.querySelectorAll('.few-items-only-item').forEach(function (el) {
                el.hidden = !isFewItems;
            });
            if (els.specialtyFurnitureNote) {
                els.specialtyFurnitureNote.hidden = isFewItems;
            }
            if (els.fewItemsModeNote) {
                els.fewItemsModeNote.textContent = result.isShared
                    ? 'Shared Vehicle (50% less cost) — flexible part-load schedule.'
                    : 'Dedicated Vehicle — same-day direct pickup & delivery.';
            }
            updateWhatsAppLink(result);
            scheduleGa4Estimate(result);
        } else {
            result = calculateBike();
            if (els.houseBreakdown) els.houseBreakdown.hidden = true;
            if (els.houseFooterNotes) els.houseFooterNotes.hidden = true;
            if (els.houseNotesCol) els.houseNotesCol.hidden = true;
            if (els.bikeBreakdown) els.bikeBreakdown.hidden = false;
            if (els.bikeNotesCol) els.bikeNotesCol.hidden = false;

            const bikeText = 'Est. ' + formatINR(result.est);
            if (els.estTitle) els.estTitle.textContent = 'Shared Load Bike Shifting';
            if (els.estRangeValue) els.estRangeValue.textContent = bikeText;
            if (els.estSubBadge) els.estSubBadge.textContent = 'Est. ' + formatINR(result.est) + ' (Shared Load — Negotiable)';
            if (els.bikeAvailabilityNote) {
                els.bikeAvailabilityNote.hidden = !(result.distObj && result.distObj.availability_note);
            }
            if (els.bikeNotesTitle) {
                els.bikeNotesTitle.textContent = getLabel(config.bike.classes, result.clsKey) + ' — What\'s Included';
            }

            updateWhatsAppLink(result);
            scheduleGa4Estimate(result);
        }
    }

    function formatFloorLabel(floorNum, hasLift) {
        if (floorNum === 0) return 'Ground (0)';
        const fStr = floorNum >= 6 ? '6+ Floors' : ('Floor ' + floorNum);
        return fStr + (hasLift ? ' (Lift: Yes)' : ' (Lift: No)');
    }

    function formatFloorShort(floorNum, hasLift) {
        if (floorNum === 0) return 'GF';
        const fStr = floorNum >= 6 ? '6+F' : (floorNum + 'F');
        return fStr + (hasLift ? ' lift' : ' no lift');
    }

    function buildWhatsAppMessage(result) {
        const ref = currentCalcRef || generateCalcRef();
        if (result.service === 'house') {
            const lines = [
                'Source: Website Cost Calculator',
                'Hi Ultra Pro Packers, I used your Cost Calculator and would like enquiry on this quote:',
                'Service: House Shifting',
                'Load Size: ' + getLabel(config.house.loads, result.loadKey) + (result.isShared ? ' (Shared Vehicle -50%)' : ' (Dedicated Vehicle)'),
                'Load Density: ' + getLabel(config.house.densities, state.density),
                'Distance: ' + getLabel(config.house.distances, result.distKey),
                'Pickup: ' + formatFloorLabel(state.pickupFloor, state.pickupLift),
                'Drop: ' + formatFloorLabel(state.dropFloor, state.dropLift)
            ];
            if (result.accessFee > 0) {
                lines.push('Floor / Lift Handling: ' + formatINR(result.accessFee));
            }
            lines.push(
                'Road Access: ' + (state.truckAccess === 'narrow_street' ? 'Narrow Street (>50m Walk)' : 'Direct Gate Access'),
                'AC Dismantle Only: ' + result.acDisQty + ' | AC Dismantle+Fit: ' + result.acFitQty + ' | Geyser Re-Fit: ' + result.geyserQty,
                'Estimated Range: ' + formatINR(result.grandLow) + ' \u2013 ' + formatINR(result.grandHigh),
                'Ref: ' + ref
            );
            return lines.join('\n');
        }
        const bikeLines = [
            'Source: Website Cost Calculator',
            'Hi Ultra Pro Packers, I used your Cost Calculator for Bike Shifting:',
            'Service: Bike Shifting Only',
            'Vehicle Class: ' + getLabel(config.bike.classes, result.clsKey),
            'Distance: ' + getLabel(config.bike.distances, result.distKey),
            'Estimate: Est. ' + formatINR(result.est) + ' (Shared Load - Negotiable)',
            'Ref: ' + ref
        ];
        return bikeLines.join('\n');
    }

    function buildCompactSummary(result) {
        const ref = currentCalcRef || generateCalcRef();
        const maxLen = 240;

        if (result.service !== 'house') {
            const clsLabel = getLabel(config.bike.classes, result.clsKey);
            const distLabel = result.distKey.replace('_', '–') + ' km';
            const bikeSummary = 'Estimate: ' + formatINR(result.est) + ' | Bike: ' + clsLabel + ' (' + distLabel + ', Shared) | Ref: ' + ref;
            return bikeSummary.length <= maxLen ? bikeSummary : ('Estimate: ' + formatINR(result.est) + ' | Bike ' + distLabel + ' | Ref: ' + ref);
        }

        const estPart = 'Estimate: ' + formatINR(result.grandLow) + '\u2013' + formatINR(result.grandHigh);
        const loadBase = getLabel(config.house.loads, result.loadKey).replace(' Only', '').replace(' / Studio', '').replace(' / Villa', '');
        const densityShort = { light: 'Compact', standard: 'Regular', heavy: 'Fully Furnished' }[state.density] || 'Regular';
        const distPart = result.distKey === '1501_2000' ? '1501–2000+ km' : (result.distKey.replace('_', '–') + ' km');
        const floorPart = 'Pickup: ' + formatFloorShort(state.pickupFloor, state.pickupLift) +
            ', Drop: ' + formatFloorShort(state.dropFloor, state.dropLift) +
            (result.accessFee > 0 ? ' (Floor/Lift ' + formatINR(result.accessFee) + ')' : '');

        const addonBits = [];
        if (result.acDisQty > 0) addonBits.push('AC dismantle ' + result.acDisQty);
        if (result.acFitQty > 0) addonBits.push('AC fit ' + result.acFitQty);
        if (result.geyserQty > 0) addonBits.push('Geyser ' + result.geyserQty);

        const accessPart = state.truckAccess === 'narrow_street' ? 'Narrow Street (>50m)' : '';

        function assemble(includeRoad, includeGeyser, includeDensity) {
            const parts = [estPart];
            parts.push(loadBase + (includeDensity ? (' (' + densityShort + ')') : '') + (result.isShared ? ' [Shared -50%]' : ''));
            parts.push(distPart);
            parts.push(floorPart);
            const filteredAddons = includeGeyser ? addonBits : addonBits.filter(function (b) { return b.indexOf('Geyser') !== 0; });
            if (filteredAddons.length) parts.push(filteredAddons.join(', '));
            if (includeRoad && accessPart) parts.push(accessPart);
            parts.push('Ref: ' + ref);
            return parts.join(' | ');
        }

        // B2.4: Drop optional fields in order if over limit: road access, geyser, density label
        let out = assemble(true, true, true);
        if (out.length > maxLen) out = assemble(false, true, true);
        if (out.length > maxLen) out = assemble(false, false, true);
        if (out.length > maxLen) out = assemble(false, false, false);
        return out;
    }

    function updateWhatsAppLink(result) {
        const msg = buildWhatsAppMessage(result);
        const url = 'https://wa.me/' + config.meta.whatsapp_number + '?text=' + encodeURIComponent(msg);
        if (els.whatsappQuoteBtn) els.whatsappQuoteBtn.setAttribute('href', url);
        if (els.whatsappNotesBtn) els.whatsappNotesBtn.setAttribute('href', url);
    }

    function triggerCalculate(scrollOnMobile) {
        clearTimeout(calcTimer);
        calcTimer = setTimeout(function () {
            hasCalculated = true;
            isDirty = false;
            currentCalcRef = generateCalcRef();
            renderEstimate();
            if (scrollOnMobile && window.innerWidth <= 900 && els.estimateCard) {
                els.estimateCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (els.estTitle) {
                    els.estTitle.setAttribute('tabindex', '-1');
                    els.estTitle.focus({ preventScroll: true });
                }
            }
        }, CALC_DEBOUNCE_MS);
    }

    function scheduleGa4Estimate(result) {
        clearTimeout(ga4Timer);
        const delay = (config.constraints && config.constraints.ga4_debounce_ms) || 1500;
        ga4Timer = setTimeout(function () {
            const base = getCalcEventParams(result);
            base.density = result.service === 'house' ? state.density : 'shared';
            base.addons_total = result.service === 'house' ? result.addonsTotal : 0;
            trackEvent('calc_estimate_viewed', base);
        }, delay);
    }

    function activateServiceTab(nextService, focusTab) {
        if (!els.tabHouse || !els.tabBike || state.service === nextService) return;
        state.service = nextService;
        const isHouse = nextService === 'house';
        els.tabHouse.classList.toggle('is-active', isHouse);
        els.tabBike.classList.toggle('is-active', !isHouse);
        els.tabHouse.setAttribute('aria-selected', isHouse ? 'true' : 'false');
        els.tabBike.setAttribute('aria-selected', isHouse ? 'false' : 'true');
        els.tabHouse.setAttribute('tabindex', isHouse ? '0' : '-1');
        els.tabBike.setAttribute('tabindex', isHouse ? '-1' : '0');
        if (els.housePanel) els.housePanel.hidden = !isHouse;
        if (els.bikePanel) els.bikePanel.hidden = isHouse;
        if (els.houseFooterNotes) els.houseFooterNotes.hidden = !isHouse;
        if (focusTab) {
            (isHouse ? els.tabHouse : els.tabBike).focus();
        }
        trackEvent('calc_service_switch', { service_type: nextService });
        markDirty();
    }

    function bindEvents() {
        if (els.tabHouse && els.tabBike) {
            els.tabHouse.addEventListener('click', function () {
                activateServiceTab('house', false);
            });
            els.tabBike.addEventListener('click', function () {
                activateServiceTab('bike', false);
            });
            [els.tabHouse, els.tabBike].forEach(function (tab) {
                tab.addEventListener('keydown', function (e) {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                        e.preventDefault();
                        activateServiceTab(state.service === 'house' ? 'bike' : 'house', true);
                    }
                });
            });
        }

        if (els.toggleDedicated && els.toggleShared) {
            els.toggleDedicated.addEventListener('click', function () {
                state.sharedVehicle = false;
                updateHouseLoadUI();
                markDirty();
            });
            els.toggleShared.addEventListener('click', function () {
                state.sharedVehicle = true;
                updateHouseLoadUI();
                markDirty();
            });
        }

        if (els.houseDistanceSelect) {
            els.houseDistanceSelect.addEventListener('change', function (e) {
                const val = e.target.value;
                if (config.house.distances.some(function (d) { return d.id === val; })) {
                    state.houseDistance = val;
                    markDirty();
                }
            });
        }
        if (els.bikeDistanceSelect) {
            els.bikeDistanceSelect.addEventListener('change', function (e) {
                const val = e.target.value;
                if (config.bike.distances.some(function (d) { return d.id === val; })) {
                    state.bikeDistance = val;
                    const distObj = config.bike.distances.find(function (d) { return d.id === val; });
                    if (els.bikeAvailabilityNote) {
                        els.bikeAvailabilityNote.hidden = !(distObj && distObj.availability_note);
                    }
                    markDirty();
                }
            });
        }

        if (els.pickupFloorSelect) {
            els.pickupFloorSelect.addEventListener('change', function (e) {
                state.pickupFloor = validateIntegerInput(e.target.value, 0, config.constraints.max_floor);
                e.target.value = String(state.pickupFloor);
                updateLiftControls();
                markDirty();
            });
        }
        if (els.dropFloorSelect) {
            els.dropFloorSelect.addEventListener('change', function (e) {
                state.dropFloor = validateIntegerInput(e.target.value, 0, config.constraints.max_floor);
                e.target.value = String(state.dropFloor);
                updateLiftControls();
                markDirty();
            });
        }

        if (els.pickupLiftYes && els.pickupLiftNo) {
            els.pickupLiftYes.addEventListener('click', function () {
                state.pickupLift = true;
                els.pickupLiftYes.classList.add('is-selected');
                els.pickupLiftNo.classList.remove('is-selected');
                markDirty();
            });
            els.pickupLiftNo.addEventListener('click', function () {
                state.pickupLift = false;
                els.pickupLiftNo.classList.add('is-selected');
                els.pickupLiftYes.classList.remove('is-selected');
                markDirty();
            });
        }
        if (els.dropLiftYes && els.dropLiftNo) {
            els.dropLiftYes.addEventListener('click', function () {
                state.dropLift = true;
                els.dropLiftYes.classList.add('is-selected');
                els.dropLiftNo.classList.remove('is-selected');
                markDirty();
            });
            els.dropLiftNo.addEventListener('click', function () {
                state.dropLift = false;
                els.dropLiftNo.classList.add('is-selected');
                els.dropLiftYes.classList.remove('is-selected');
                markDirty();
            });
        }

        if (els.truckNearGate && els.truckNarrowStreet) {
            els.truckNearGate.addEventListener('click', function () {
                state.truckAccess = 'near_gate';
                els.truckNearGate.classList.add('is-selected');
                els.truckNarrowStreet.classList.remove('is-selected');
                if (els.roadAccessHelper) els.roadAccessHelper.hidden = true;
                markDirty();
            });
            els.truckNarrowStreet.addEventListener('click', function () {
                state.truckAccess = 'narrow_street';
                els.truckNarrowStreet.classList.add('is-selected');
                els.truckNearGate.classList.remove('is-selected');
                if (els.roadAccessHelper) els.roadAccessHelper.hidden = false;
                markDirty();
            });
        }

        // AC Checkbox + Mode + Qty + Conditional Geyser
        if (els.acEnableCheck) {
            els.acEnableCheck.addEventListener('change', function (e) {
                state.acEnabled = Boolean(e.target.checked);
                if (state.acEnabled && state.acQty < 1) {
                    state.acQty = 1;
                }
                updateAcAndGeyserUI();
                markDirty();
            });
        }
        if (els.acModeDismantle && els.acModeFit) {
            els.acModeDismantle.addEventListener('click', function () {
                state.acMode = 'dismantle';
                updateAcAndGeyserUI();
                markDirty();
            });
            els.acModeFit.addEventListener('click', function () {
                state.acMode = 'fit';
                updateAcAndGeyserUI();
                markDirty();
            });
        }

        bindStepper('acQty', 1, config.addons.ac_dismantle_fit.max_qty, els.acQtyVal, els.acQtyMinus, els.acQtyPlus, els.acQtyErr);
        bindStepper('geyserFit', 0, config.addons.geyser_refit.max_qty, els.geyserVal, els.geyserMinus, els.geyserPlus, els.geyserErr);

        // Calculate button
        if (els.calculateBtn) {
            els.calculateBtn.addEventListener('click', function () {
                triggerCalculate(true);
            });
        }

        const cooldownMs = (config.constraints && config.constraints.whatsapp_cooldown_ms) || 2000;
        [els.whatsappQuoteBtn, els.whatsappNotesBtn].forEach(function (waBtn) {
            if (!waBtn) return;
            waBtn.addEventListener('click', function (e) {
                if (isCoolingDown(waBtn, cooldownMs)) {
                    e.preventDefault();
                    return;
                }
                const result = state.service === 'house' ? calculateHouse() : calculateBike();
                updateWhatsAppLink(result);
                trackEvent('calc_whatsapp_click', getCalcEventParams(result));
                fireGadsConversion('whatsapp_click');
            });
        });
        if (els.callQuoteBtn) {
            els.callQuoteBtn.addEventListener('click', function (e) {
                if (isCoolingDown(els.callQuoteBtn, cooldownMs)) {
                    e.preventDefault();
                    return;
                }
                trackEvent('calc_call_click', getCalcEventParams());
                fireGadsConversion('call_click');
            });
        }
        if (els.modalQuoteBtn) {
            els.modalQuoteBtn.addEventListener('click', function () {
                if (isCoolingDown(els.modalQuoteBtn, cooldownMs)) return;
                const notesEl = document.getElementById('modal-notes');
                const result = state.service === 'house' ? calculateHouse() : calculateBike();
                if (notesEl) {
                    notesEl.value = buildCompactSummary(result);
                }
                trackEvent('calc_quote_modal_open', getCalcEventParams(result));
                if (typeof window.openQuoteModal === 'function') {
                    window.openQuoteModal(state.service === 'bike' ? 'bike-transport' : 'home-relocation');
                }
            });
        }
        if (els.modalQuoteForm) {
            els.modalQuoteForm.addEventListener('submit', function () {
                trackEvent('calc_quote_modal_submit', getCalcEventParams());
                fireGadsConversion('form_submit');
            });
        }

        if (els.calcBackToTop) {
            const toggleBackToTop = function () {
                els.calcBackToTop.hidden = window.scrollY < 360;
            };
            window.addEventListener('scroll', toggleBackToTop, { passive: true });
            toggleBackToTop();
            els.calcBackToTop.addEventListener('click', function () {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    }

    function bindStepper(stateKey, min, max, valEl, minusBtn, plusBtn, errEl) {
        if (!valEl || !minusBtn || !plusBtn) return;
        minusBtn.addEventListener('click', function () {
            const rawNext = Math.max(min, state[stateKey] - 1);
            const next = validateIntegerInput(rawNext, min, max, errEl);
            state[stateKey] = next;
            valEl.textContent = String(next);
            markDirty();
        });
        plusBtn.addEventListener('click', function () {
            const rawNext = Math.min(max, state[stateKey] + 1);
            const next = validateIntegerInput(rawNext, min, max, errEl);
            state[stateKey] = next;
            valEl.textContent = String(next);
            markDirty();
        });
    }

    function bootstrapCalculator(data) {
        if (!validateConfig(data)) {
            showErrorBanner('Live calculator rates are temporarily unavailable. Please call +91 63828 37690 or message us on WhatsApp for an instant quote.');
            return;
        }
        config = data;
        if (els.calcFallback) els.calcFallback.hidden = true;
        if (els.calcApp) els.calcApp.hidden = false;
        renderHouseInputs();
        renderBikeInputs();
        updateHouseLoadUI();
        updateHouseDensityUI();
        updateLiftControls();
        updateBikeClassUI();
        updateAcAndGeyserUI();
        bindEvents();
        updateWhatsAppLink(calculateHouse());
    }

    function init() {
        cacheDom();
        if (window.location.protocol === 'file:') {
            bootstrapCalculator(FALLBACK_CONFIG);
            return;
        }
        fetch(CONFIG_URL)
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(function (data) {
                if (!validateConfig(data)) {
                    throw new Error('Invalid calculator configuration.');
                }
                bootstrapCalculator(data);
            })
            .catch(function (err) {
                if (typeof console !== 'undefined' && console.warn) {
                    console.warn('[Calculator] Live pricing-config.json unavailable, using embedded fallback:', err && err.message ? err.message : err);
                }
                bootstrapCalculator(FALLBACK_CONFIG);
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
