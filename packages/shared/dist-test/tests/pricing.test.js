import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuotePricing, haversineMiles } from '../src/utils/index.js';
test('haversineMiles returns a meaningful route distance', () => {
    const miles = haversineMiles({ lat: 34.0522, lng: -118.2437 }, { lat: 40.7128, lng: -74.006 });
    assert.ok(miles > 2400);
    assert.ok(miles < 2600);
});
test('calculateQuotePricing includes markup and surcharges', () => {
    const pricing = calculateQuotePricing({
        distanceMiles: 1200,
        carrierType: 'open',
        deliverySpeed: 'expedited',
        vehicleCondition: 'running',
        brokerFee: 200,
        optionalSurcharges: [
            { label: 'Residential pickup', amount: 75 },
            { label: 'Liftgate handling', amount: 90 },
        ],
        vehicles: [
            { year: 2023, make: 'Tesla', model: 'Model Y', vehicleType: 'suv', vehicleCondition: 'running' },
            { year: 1969, make: 'Ford', model: 'Mustang', vehicleType: 'classic', vehicleCondition: 'running' },
        ],
    });
    assert.equal(pricing.vehicleCount, 2);
    assert.ok(pricing.baseTransportCost > 0);
    assert.ok(pricing.totalClientPrice > pricing.totalCarrierPrice);
});
