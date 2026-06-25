const API_BASE = "http://localhost:8000/api";

function getHeaders() {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function request(path: string, options: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "API request failed");
  }

  return response.json();
}

export const api = {
  // Auth
  register: (data: any) => request("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: any) => request("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: () => request("/auth/me"),

  // Products
  createProduct: (data: any) => request("/products", { method: "POST", body: JSON.stringify(data) }),
  listProducts: (category?: string) => request(`/products${category ? `?category=${category}` : ""}`),
  listCompanyProducts: () => request("/products/company"),
  listAdminProducts: () => request("/products/admin"),
  approveProduct: (id: string, isApproved: boolean) =>
    request(`/products/${id}/approve`, { method: "PUT", body: JSON.stringify({ isApproved }) }),
  deleteProduct: (id: string) => request(`/products/${id}`, { method: "DELETE" }),
  generateProductDetails: (name: string, brief: string) =>
    request("/products/generate-details", { method: "POST", body: JSON.stringify({ name, brief }) }),
  listProductSuggestions: () => request("/products/suggestions"),

  // Leads
  createLead: (data: { productId: string; customerProblem: string; aiMatchScore: number }) =>
    request("/leads", { method: "POST", body: JSON.stringify(data) }),
  listCompanyLeads: () => request("/leads/company"),
  listCustomerLeads: () => request("/leads/customer"),
  updateLeadStatus: (id: string, status: string) =>
    request(`/leads/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),

  // Analytics
  trackView: (id: string) => request(`/analytics/product/${id}/view`, { method: "POST" }),
  getCompanyAnalytics: () => request("/analytics/company"),
  getAdminAnalytics: () => request("/analytics/admin"),

  // AI Matches
  analyzeProblem: (problemText: string) =>
    request("/chat/analyze", { method: "POST", body: JSON.stringify({ problemText }) }),
  chatAssistant: (chatHistory: any[], userMessage: string) =>
    request("/chat/assistant", { method: "POST", body: JSON.stringify({ chatHistory, userMessage }) }),
};
