const WORKSPACE_KEY = 'skillswap_workspace_id';

export class ApiRepository {
  constructor(baseUrl = '/api/v1') {
    this.baseUrl = baseUrl;
  }

  getWorkspaceId() {
    try {
      return localStorage.getItem(WORKSPACE_KEY);
    } catch {
      return null;
    }
  }

  async ensureWorkspace() {
    let wsId = this.getWorkspaceId();
    if (wsId) return wsId;
    const res = await fetch(`${this.baseUrl}/workspaces`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'Failed to create workspace');
    wsId = json.data.workspaceId;
    try {
      localStorage.setItem(WORKSPACE_KEY, wsId);
    } catch {
      // ignore
    }
    return wsId;
  }

  async request(path, options = {}) {
    const wsId = await this.ensureWorkspace();
    const headers = {
      'Content-Type': 'application/json',
      'X-Workspace-Id': wsId,
      ...(options.headers || {}),
    };
    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json?.error?.message || 'Request failed', code: json?.error?.code };
    }
    return { ok: true, data: json.data };
  }
}

export const useApiBackend = import.meta.env.VITE_USE_API === 'true';
