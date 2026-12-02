// 與 Flask 後端溝通的小工具；同網域部署，Session Cookie 會自動帶上
const API = {
  async request(method, url, body) {
    const opts = { method, headers: {}, credentials: "same-origin" };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(url, opts);
    } catch (e) {
      throw new Error("連不到伺服器，請檢查網路");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.error || `請求失敗（${res.status}）`);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get(url) { return this.request("GET", url); },
  post(url, body = {}) { return this.request("POST", url, body); },
  del(url) { return this.request("DELETE", url); },

  me: () => API.get("/api/auth/me"),
  login: (username, password) => API.post("/api/auth/login", { username, password }),
  register: (username, password, displayName) => API.post("/api/auth/register", { username, password, displayName }),
  logout: () => API.post("/api/auth/logout"),

  gameData: () => API.get("/api/game/data"),
  progress: () => API.get("/api/game/progress"),
  submitResult: (result) => API.post("/api/game/result", result),

  friends: () => API.get("/api/friends"),
  searchUsers: (q) => API.get(`/api/friends/search?q=${encodeURIComponent(q)}`),
  sendRequest: (username) => API.post("/api/friends/request", { username }),
  requests: () => API.get("/api/friends/requests"),
  respond: (requestId, accept) => API.post("/api/friends/respond", { requestId, accept }),
  removeFriend: (username) => API.del(`/api/friends/${encodeURIComponent(username)}`),
};
