import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE = "http://localhost:3001/api";

class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  async init() {
    this.accessToken = await AsyncStorage.getItem("accessToken");
    this.refreshToken = await AsyncStorage.getItem("refreshToken");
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

  async setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    await AsyncStorage.setItem("accessToken", accessToken);
    await AsyncStorage.setItem("refreshToken", refreshToken);
  }

  async logout() {
    this.accessToken = null;
    this.refreshToken = null;
    await AsyncStorage.removeItem("accessToken");
    await AsyncStorage.removeItem("refreshToken");
  }

  isAuthenticated() {
    return !!this.accessToken;
  }

  async register(email: string, password: string, name: string) {
    const data = await this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    });
    this.setTokens(data.accessToken, data.refreshToken);
    return data.user;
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

  async updateProfile(data: {
    name?: string;
    pushNotifications?: boolean;
    emailNotifications?: boolean;
    mutedAssets?: string[];
  }) {
    return this.request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async getSignals(params: Record<string, string> = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/signals?${query}`);
  }

  async getSignal(id: string) {
    return this.request(`/signals/${id}`);
  }

  async getAvailableAssets() {
    return this.request("/signals/assets");
  }

  async getPerformanceStats() {
    return this.request("/signals/stats");
  }

  async getFeedback(signalId: string) {
    return this.request(`/feedback/signal/${signalId}`);
  }

  async createFeedback(signalId: string, comment: string) {
    return this.request(`/feedback/signal/${signalId}`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    });
  }

  async registerFcmToken(token: string) {
    return this.request("/notifications/fcm-token", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  }

  async markSignalRead(signalId: string) {
    return this.request(`/notifications/read/${signalId}`, {
      method: "POST",
    });
  }
}

export const api = new ApiClient();
