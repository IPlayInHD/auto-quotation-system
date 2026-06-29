const BASE = '/api';

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  // Company
  getCompany: () => req('GET', '/company'),
  updateCompany: (data) => req('PUT', '/company', data),

  // Clients
  getClients: () => req('GET', '/clients'),
  createClient: (data) => req('POST', '/clients', data),
  updateClient: (id, data) => req('PUT', `/clients/${id}`, data),
  deleteClient: (id) => req('DELETE', `/clients/${id}`),

  // Categories
  getCategories: () => req('GET', '/categories'),
  createCategory: (data) => req('POST', '/categories', data),
  updateCategory: (id, data) => req('PUT', `/categories/${id}`, data),
  deleteCategory: (id) => req('DELETE', `/categories/${id}`),

  // Items
  getItems: () => req('GET', '/items'),
  createItem: (data) => req('POST', '/items', data),
  updateItem: (id, data) => req('PUT', `/items/${id}`, data),
  deleteItem: (id) => req('DELETE', `/items/${id}`),

  // Quotes
  getQuotes: () => req('GET', '/quotes'),
  getQuote: (id) => req('GET', `/quotes/${id}`),
  createQuote: (data) => req('POST', '/quotes', data),
  updateQuote: (id, data) => req('PUT', `/quotes/${id}`, data),
  deleteQuote: (id) => req('DELETE', `/quotes/${id}`),
  duplicateQuote: (id) => req('POST', `/quotes/${id}/duplicate`),
  pdfUrl: (id) => `${BASE}/quotes/${id}/pdf`,
};
