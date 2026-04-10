import type { QuotePricingBreakdown, QuotePricingInput, Role } from '../types/index.js';

export const cn = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ');

export const formatCurrency = (value: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);

export const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));

export const formatDistanceKm = (distanceMiles: number) =>
  `${Math.round(distanceMiles * 1.60934).toLocaleString('en-IN')} km`;

export const percentageChange = (current: number, previous: number) => {
  if (!previous) return 100;
  return Number((((current - previous) / previous) * 100).toFixed(1));
};

export const haversineMiles = (
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadiusMiles = 3958.8;
  const deltaLat = toRad(b.lat - a.lat);
  const deltaLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return Number((earthRadiusMiles * c).toFixed(1));
};

const vehicleTypeMultipliers: Record<string, number> = {
  sedan: 1,
  suv: 1.12,
  truck: 1.22,
  luxury: 1.2,
  classic: 1.28,
  motorcycle: 0.8,
};

const carrierTypeMultipliers: Record<string, number> = {
  open: 1,
  enclosed: 1.35,
  expedited_enclosed: 1.6,
};

const speedMultipliers: Record<string, number> = {
  standard: 1,
  priority: 1.12,
  expedited: 1.24,
};

export const calculateQuotePricing = (
  input: QuotePricingInput,
): QuotePricingBreakdown => {
  const basePerMile =
    input.distanceMiles > 1200 ? 24 : input.distanceMiles > 600 ? 27 : 31;
  const distanceCost = input.distanceMiles * basePerMile;
  const vehicleTypePremium = input.vehicles.reduce((sum, vehicle) => {
    return sum + distanceCost * (vehicleTypeMultipliers[vehicle.vehicleType] - 1) * 0.14;
  }, 0);
  const carrierTypePremium =
    distanceCost * (carrierTypeMultipliers[input.carrierType] - 1) * 0.55;
  const deliverySpeedPremium =
    distanceCost * (speedMultipliers[input.deliverySpeed] - 1) * 0.42;
  const conditionSurcharge = input.vehicleCondition === 'inoperable' ? input.vehicles.length * 3500 : 0;
  const optionalSurchargesTotal = input.optionalSurcharges.reduce(
    (sum, surcharge) => sum + surcharge.amount,
    0,
  );
  const baseTransportCost =
    distanceCost + vehicleTypePremium + carrierTypePremium + deliverySpeedPremium;
  const totalCarrierPrice = Number(
    (baseTransportCost + conditionSurcharge + optionalSurchargesTotal).toFixed(2),
  );
  const totalClientPrice = Number((totalCarrierPrice + input.brokerFee).toFixed(2));

  return {
    baseTransportCost: Number(baseTransportCost.toFixed(2)),
    distanceCost: Number(distanceCost.toFixed(2)),
    vehicleTypePremium: Number(vehicleTypePremium.toFixed(2)),
    deliverySpeedPremium: Number(deliverySpeedPremium.toFixed(2)),
    carrierTypePremium: Number(carrierTypePremium.toFixed(2)),
    conditionSurcharge,
    optionalSurchargesTotal,
    brokerFee: input.brokerFee,
    totalCarrierPrice,
    totalClientPrice,
    vehicleCount: input.vehicles.length,
  };
};

export const roleCanManageUsers = (role: Role) =>
  role === 'super_admin' || role === 'admin' || role === 'company_admin';

export const roleCanAccessSettings = (role: Role) => role === 'super_admin';

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const createSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');