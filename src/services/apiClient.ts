const API_BASE = '/api';

export const apiClient = {
  async getHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async getUsers() {
    const res = await fetch(`${API_BASE}/users`);
    return await res.json();
  },

  async getProducts() {
    const res = await fetch(`${API_BASE}/products`);
    return await res.json();
  },

  async getPurchasesAndExpenses() {
    const res = await fetch(`${API_BASE}/purchases-expenses`);
    return await res.json();
  },

  async createPurchase(data: any) {
    const res = await fetch(`${API_BASE}/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async createExpense(data: any) {
    const res = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async approveTransaction(id: string, approverId: string) {
    const res = await fetch(`${API_BASE}/transactions/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approver_id: approverId }),
    });
    return await res.json();
  },

  async rejectTransaction(id: string, approverId: string, reason: string) {
    const res = await fetch(`${API_BASE}/transactions/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approver_id: approverId, reason }),
    });
    return await res.json();
  },

  async getSales() {
    const res = await fetch(`${API_BASE}/sales`);
    return await res.json();
  },

  async createSale(data: any) {
    const res = await fetch(`${API_BASE}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async getAttendances() {
    const res = await fetch(`${API_BASE}/attendances`);
    return await res.json();
  },

  async clockIn(data: any) {
    const res = await fetch(`${API_BASE}/attendances/clock-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async clockOut(data: any) {
    const res = await fetch(`${API_BASE}/attendances/clock-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async getJournals() {
    const res = await fetch(`${API_BASE}/journals`);
    return await res.json();
  },

  async getStockMovements() {
    const res = await fetch(`${API_BASE}/stock-movements`);
    return await res.json();
  },

  async getDeliveryOrders() {
    const res = await fetch(`${API_BASE}/delivery-orders`);
    return await res.json();
  },

  async getKitchenOrders() {
    const res = await fetch(`${API_BASE}/kitchen-orders`);
    return await res.json();
  },

  async getPayrollSlips() {
    const res = await fetch(`${API_BASE}/payroll-slips`);
    return await res.json();
  },

  async getSettings() {
    const res = await fetch(`${API_BASE}/settings`);
    return await res.json();
  },
};
