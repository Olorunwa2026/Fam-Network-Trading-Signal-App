const API_BASE = "/api";

class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.accessToken = localStorage.getItem("accessToken");
    this.refreshToken = localStorage.getItem("refreshToken");
  }

  private async request(path: string, options: RequestInit = {}): Promise<any> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (this.accessToken) {
      headers["Authorization"] = `Bearer ${this.accessToken}`;
    }

    let response = await fetch(`${API_BASE}${path}`, { ...options, headers });

    if (response.status === 401 && this.refreshToken) {
      const refreshed = await this.refreshAccessToken();
      if (refreshed) {
        headers["Authorization"] = `Bearer ${this.accessToken}`;
        response = await fetch(`${API_BASE}${path}`, { ...options, headers });
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Request failed" }));
      throw new Error(error.error || "Request failed");
    }

    return response.json();
  }

  private async refreshAccessToken(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (!response.ok) {
        this.logout();
        return false;
      }

      const data = await response.json();
      this.setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
  }

  logout() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  }

  isAuthenticated() {
    return !!this.accessToken;
  }

  async login(email: string, password: string) {
    const data = await this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    this.setTokens(data.accessToken, data.refreshToken);
    return data.user;
  }

  async getProfile() {
    return this.request("/auth/profile");
  }

  // Signals
  async getSignals(params: Record<string, string> = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/signals?${query}`);
  }

  async getSignal(id: string) {
    return this.request(`/signals/${id}`);
  }

  async createSignal(data: any) {
    return this.request("/signals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateSignal(id: string, data: any) {
    return this.request(`/signals/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteSignal(id: string) {
    return this.request(`/signals/${id}`, { method: "DELETE" });
  }

  async getSignalStats() {
    return this.request("/signals/stats");
  }

  async getAvailableAssets() {
    return this.request("/signals/assets");
  }

  // Feedback
  async getSignalFeedback(signalId: string) {
    return this.request(`/feedback/signal/${signalId}`);
  }

  async deleteFeedback(id: string) {
    return this.request(`/feedback/${id}`, { method: "DELETE" });
  }

  // Notifications
  async getDeliveryStats(signalId: string) {
    return this.request(`/notifications/delivery/${signalId}`);
  }
}

export const api = new ApiClient();
