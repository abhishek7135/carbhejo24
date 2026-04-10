import { haversineMiles } from '@carbhejo/shared';

const mockLocations: Record<string, { city: string; lat: number; lng: number; state: string }> = {
  delhi: { city: 'Delhi', lat: 28.6139, lng: 77.209, state: 'DL' },
  gurugram: { city: 'Gurugram', lat: 28.4595, lng: 77.0266, state: 'HR' },
  mumbai: { city: 'Mumbai', lat: 19.076, lng: 72.8777, state: 'MH' },
  pune: { city: 'Pune', lat: 18.5204, lng: 73.8567, state: 'MH' },
  bengaluru: { city: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'KA' },
  chennai: { city: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'TN' },
  hyderabad: { city: 'Hyderabad', lat: 17.385, lng: 78.4867, state: 'TG' },
  ahmedabad: { city: 'Ahmedabad', lat: 23.0225, lng: 72.5714, state: 'GJ' },
  jaipur: { city: 'Jaipur', lat: 26.9124, lng: 75.7873, state: 'RJ' },
  kolkata: { city: 'Kolkata', lat: 22.5726, lng: 88.3639, state: 'WB' },
};

const locate = (value: string) => {
  const key = value.toLowerCase().replace(/[^a-z]/g, '');
  return mockLocations[key] || { city: 'Nagpur', lat: 21.1458, lng: 79.0882, state: 'MH' };
};

export const mapsService = {
  async addressSuggestions(query: string) {
    const normalized = query.toLowerCase().replace(/[^a-z]/g, '');
    return Object.entries(mockLocations)
      .filter(([key, value]) => key.includes(normalized) || value.city.toLowerCase().includes(normalized))
      .slice(0, 6)
      .map(([, value]) => ({
        label: `${value.city} Vehicle Hub`,
        addressLine1: `${value.city} Auto Logistics Yard`,
        city: value.city,
        state: value.state,
        postalCode: '110001',
        country: 'India',
        lat: value.lat,
        lng: value.lng,
      }));
  },

  async validateAddress(address: Record<string, any>) {
    if (address.lat && address.lng) {
      return address;
    }
    const located = locate(address.city || address.label || 'india');
    return { ...address, lat: located.lat, lng: located.lng, state: address.state || located.state, country: address.country || 'India' };
  },

  async estimateRoute(pickup: Record<string, any>, delivery: Record<string, any>) {
    const start = await this.validateAddress(pickup);
    const end = await this.validateAddress(delivery);
    const distanceMiles = haversineMiles(
      { lat: start.lat, lng: start.lng },
      { lat: end.lat, lng: end.lng },
    );
    return {
      distanceMiles,
      estimatedDurationHours: Number((distanceMiles / 34).toFixed(1)),
      polyline: [
        { lat: start.lat, lng: start.lng },
        {
          lat: Number((((start.lat + end.lat) / 2) + 0.65).toFixed(4)),
          lng: Number((((start.lng + end.lng) / 2) - 0.35).toFixed(4)),
        },
        { lat: end.lat, lng: end.lng },
      ],
    };
  },
};