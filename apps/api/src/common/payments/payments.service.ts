export const paymentsService = {
  async createPaymentIntent(input: { amount: number; currency?: string; metadata?: Record<string, unknown> }) {
    return {
      provider: 'mock',
      clientSecret: `pi_mock_${Date.now()}`,
      amount: input.amount,
      currency: input.currency || 'usd',
      metadata: input.metadata || {},
      status: 'requires_confirmation',
    };
  },
};
