const mockDecode = (vin: string) => {
  const last = vin.slice(-1).toUpperCase();
  const type = ['sedan', 'suv', 'truck', 'luxury'][vin.length % 4];
  return {
    vin,
    year: 2019 + (vin.charCodeAt(0) % 6),
    make: last < 'H' ? 'Toyota' : last < 'P' ? 'BMW' : 'Ford',
    model: type === 'suv' ? 'X5' : type === 'truck' ? 'F-150' : type === 'luxury' ? 'S-Class' : 'Camry',
    vehicleType: type,
    condition: 'running',
  };
};

export const vinService = {
  async decode(vin: string) {
    return mockDecode(vin);
  },
};
