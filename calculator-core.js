(function (global) {
    'use strict';

    function formatINR(num) {
        return '\u20B9' + Math.round(Number(num) || 0).toLocaleString('en-IN');
    }

    function formatRange(low, high) {
        return formatINR(low) + ' \u2013 ' + formatINR(high);
    }

    function roundStep(val, step) {
        var s = Number(step) || 1;
        return Math.round(val / s) * s;
    }

    function validateConfig(data) {
        if (!data || typeof data !== 'object') return false;
        if (!data.meta || !data.adjustments || !data.house || !data.bike || !data.addons || !data.constraints) return false;
        if (!Array.isArray(data.house.loads) || !Array.isArray(data.house.distances) || !Array.isArray(data.house.densities)) return false;
        if (!data.house.rates || !data.house.access_rules) return false;
        var rules = data.house.access_rules;
        if (typeof rules.lift_free_combined_floors !== 'number' || typeof rules.lift_extra_per_floor !== 'number' || typeof rules.lift_max_fee !== 'number') {
            return false;
        }
        if (!Array.isArray(data.bike.classes) || !Array.isArray(data.bike.distances) || !data.bike.rates) return false;
        return true;
    }

    function clampFloor(val, maxFloor) {
        var max = typeof maxFloor === 'number' ? maxFloor : 20;
        var n = parseInt(String(val), 10);
        if (Number.isNaN(n) || n < 0) return 0;
        return Math.min(max, n);
    }

    function computeHouseDensityBand(config, loadKey, distKey, density, isShared) {
        var rate = config.house.rates[loadKey][distKey];
        var adj = config.adjustments;
        var mult = (1 + adj.house_adjustment_pct / 100) * (isShared ? adj.few_items_shared_multiplier : 1);

        var sMin = roundStep(rate.min * mult, adj.house_round_step);
        var sQuote = roundStep(rate.quote * mult, adj.house_round_step);
        var sMax = roundStep(rate.max * mult, adj.house_round_step);
        var midHigh = roundStep((sQuote + sMax) / 2, adj.house_round_step);

        var low = sQuote;
        var high = midHigh;
        if (density === 'light') {
            low = sMin;
            high = sQuote;
        } else if (density === 'heavy') {
            low = midHigh;
            high = sMax;
        }

        if (high <= low) {
            high = low + (adj.min_display_spread || 500);
        }

        return { low: low, high: high, sMin: sMin, sQuote: sQuote, sMax: sMax };
    }

    function computeLiftFee(rules, pickupFloor, pickupLift, dropFloor, dropLift) {
        var combinedLiftFloors = (pickupLift ? pickupFloor : 0) + (dropLift ? dropFloor : 0);
        if (combinedLiftFloors <= rules.lift_free_combined_floors) return 0;
        return Math.min((combinedLiftFloors - rules.lift_free_combined_floors) * rules.lift_extra_per_floor, rules.lift_max_fee);
    }

    function computeAcDisFee(acDisCfg, qty) {
        if (!qty || qty <= 0) return 0;
        if (qty < acDisCfg.tiers.length) return acDisCfg.tiers[qty];
        return acDisCfg.tiers[acDisCfg.tiers.length - 1] + (qty - (acDisCfg.tiers.length - 1)) * acDisCfg.extra_unit_from_4th;
    }

    function computeAcFitFee(acFitCfg, qty) {
        if (!qty || qty <= 0) return 0;
        if (qty === 1) return acFitCfg.single_unit;
        return qty * acFitCfg.multi_unit_each;
    }

    function calculateHouseEstimate(config, input) {
        var opts = input || {};
        var loadKey = config.house.rates[opts.load] ? opts.load : '1bhk';
        var distKey = config.house.rates[loadKey][opts.houseDistance] ? opts.houseDistance : '0_10';
        var density = opts.density || 'standard';
        var isShared = loadKey === 'few_items' && Boolean(opts.sharedVehicle);

        var band = computeHouseDensityBand(config, loadKey, distKey, density, isShared);
        var rules = config.house.access_rules;
        var maxFloor = (config.constraints && config.constraints.max_floor) || 20;
        var pFloor = clampFloor(opts.pickupFloor || 0, maxFloor);
        var dFloor = clampFloor(opts.dropFloor || 0, maxFloor);
        var pLift = opts.pickupLift !== undefined ? Boolean(opts.pickupLift) : true;
        var dLift = opts.dropLift !== undefined ? Boolean(opts.dropLift) : true;

        var nlFloors = (pLift ? 0 : pFloor) + (dLift ? 0 : dFloor);
        var nlFee = 0;
        if (nlFloors > 0) {
            if (rules.no_lift_large_loads.indexOf(loadKey) !== -1) {
                nlFee = nlFloors * rules.no_lift_per_floor_large;
            } else {
                nlFee = nlFloors * rules.no_lift_per_floor_standard +
                    (nlFloors >= rules.no_lift_extra_crew_threshold_floors ? rules.no_lift_extra_crew_fee : 0);
            }
        }

        var liftFee = computeLiftFee(rules, pFloor, pLift, dFloor, dLift);
        var accessFee = nlFee + liftFee;

        var acEnabled = Boolean(opts.acEnabled);
        var acMode = opts.acMode || 'dismantle';
        var acQty = Number(opts.acQty) || 0;
        var acDisQty = acEnabled && acMode === 'dismantle' ? acQty : 0;
        var acFitQty = acEnabled && acMode === 'fit' ? acQty : 0;
        var geyserQty = acEnabled && acMode === 'fit' ? (Number(opts.geyserFit) || 0) : 0;

        var acDisFee = computeAcDisFee(config.addons.ac_dismantle_only, acDisQty);
        var acFitFee = computeAcFitFee(config.addons.ac_dismantle_fit, acFitQty);
        var geyserFee = geyserQty * config.addons.geyser_refit.unit_price;
        var addonsTotal = acDisFee + acFitFee + geyserFee;

        var coreWithAccessLow = band.low + accessFee;
        var coreWithAccessHigh = band.high + accessFee;
        var grandLow = coreWithAccessLow + addonsTotal;
        var grandHigh = coreWithAccessHigh + addonsTotal;

        return {
            service: 'house',
            loadKey: loadKey,
            distKey: distKey,
            density: density,
            isShared: isShared,
            coreLow: coreWithAccessLow,
            coreHigh: coreWithAccessHigh,
            nlFee: nlFee,
            liftFee: liftFee,
            accessFee: accessFee,
            acDisQty: acDisQty,
            acDisFee: acDisFee,
            acFitQty: acFitQty,
            acFitFee: acFitFee,
            geyserQty: geyserQty,
            geyserFee: geyserFee,
            addonsTotal: addonsTotal,
            grandLow: grandLow,
            grandHigh: grandHigh
        };
    }

    function calculateBikeEstimate(config, input) {
        var opts = input || {};
        var clsKey = config.bike.rates[opts.bikeClass] ? opts.bikeClass : 'bike_150_250';
        var distKey = config.bike.rates[clsKey][opts.bikeDistance] ? opts.bikeDistance : '0_400';
        var rawRate = config.bike.rates[clsKey][distKey];
        var adj = config.adjustments;
        var est = roundStep(rawRate * (1 + adj.bike_adjustment_pct / 100), adj.bike_round_step);
        var distObj = config.bike.distances.find(function (d) { return d.id === distKey; });

        return {
            service: 'bike',
            clsKey: clsKey,
            distKey: distKey,
            est: est,
            distObj: distObj
        };
    }

    var api = {
        formatINR: formatINR,
        formatRange: formatRange,
        roundStep: roundStep,
        validateConfig: validateConfig,
        computeHouseDensityBand: computeHouseDensityBand,
        computeLiftFee: computeLiftFee,
        computeAcDisFee: computeAcDisFee,
        computeAcFitFee: computeAcFitFee,
        calculateHouseEstimate: calculateHouseEstimate,
        calculateBikeEstimate: calculateBikeEstimate
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        global.UltraProCalcCore = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
