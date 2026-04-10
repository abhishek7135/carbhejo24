export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'CarBhejo API',
    version: '1.0.0',
    description: 'Multi-tenant vehicle transport brokerage and operations API for India',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/auth/login': { post: { summary: 'Login' } },
    '/auth/register': { post: { summary: 'Register a new company admin' } },
    '/quotes': { get: { summary: 'List quotes' }, post: { summary: 'Create a quote' } },
    '/orders': { get: { summary: 'List orders' }, post: { summary: 'Create an order' } },
    '/documents/upload': { post: { summary: 'Upload a document' } },
    '/analytics/overview': { get: { summary: 'Get dashboard metrics' } },
  },
};