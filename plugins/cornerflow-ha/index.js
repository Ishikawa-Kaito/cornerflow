let ws = null;
let reconnectTimer = null;
let reconnectDelay = 1000;
const MAX_RECONNECT_DELAY = 10000;
const stateCache = new Map();
let panelVisible = false;
let pluginApi = null;
let msgId = 1;


export async function onLoad(api) {
  pluginApi = api;
  const serverUrl = await api.storage.get("server_url");
  const token = await api.storage.get("token");

  if (serverUrl && token) {
    console.log("[HA Plugin] Loaded. Connecting WebSocket to:", serverUrl);
    connectWebSocket(api);
  } else {
    console.log("[HA Plugin] Loaded. Server not configured yet.");
  }
}

export async function onPanelShow(api) {
  panelVisible = true;
  pluginApi = api;

  if (!ws || ws.readyState !== WebSocket.OPEN) {
    connectWebSocket(api);
  }

  pushAllCachedStates(api);
}

export async function onPanelHide(api) {
  panelVisible = false;
}

export const actions = {
  "ha-toggle": async (params, api) => {
    const serverUrl = await api.storage.get("server_url");
    const token = await api.storage.get("token");

    if (!serverUrl || !token) {
      throw new Error("请先在设置中配置 HomeAssistant 服务器地址和访问令牌");
    }

    const entityId = params.entity_id;
    if (!entityId) {
      throw new Error("缺少实体ID参数");
    }

    const url = `${serverUrl.replace(/\/+$/, "")}/api/services/homeassistant/toggle`;

    const response = await api.http.post(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ entity_id: entityId }),
    });

    if (response.status >= 400) {
      throw new Error(`HomeAssistant API 错误: ${response.status}`);
    }
  },
};


export async function getActionState(actionId, params, api) {
  if (actionId !== "ha-toggle") return null;

  const entityId = params.entity_id;
  if (!entityId) return { active: false };

  const cached = stateCache.get(entityId);
  if (cached) return { active: cached.state === "on" };

  const serverUrl = await api.storage.get("server_url");
  const token = await api.storage.get("token");
  if (!serverUrl || !token) return { active: false };

  try {
    const url = `${serverUrl.replace(/\/+$/, "")}/api/states/${entityId}`;
    const response = await api.http.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status >= 400) return { active: false };
    return { active: response.body?.state === "on" };
  } catch {
    return { active: false };
  }
}

export async function getWidgetData(widgetType, params, api) {
  if (widgetType !== "ha-sensor") return null;

  const entityId = params.entity_id;
  if (!entityId) return null;

  const cached = stateCache.get(entityId);
  if (cached) {
    return {
      value: cached.state ?? "--",
      unit: cached.attributes?.unit_of_measurement || "",
      label: cached.attributes?.friendly_name || entityId,
    };
  }

  const serverUrl = await api.storage.get("server_url");
  const token = await api.storage.get("token");
  if (!serverUrl || !token) return null;

  try {
    const url = `${serverUrl.replace(/\/+$/, "")}/api/states/${entityId}`;
    const response = await api.http.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status >= 400) return null;
    const body = response.body;
    return {
      value: body?.state ?? "--",
      unit: body?.attributes?.unit_of_measurement || "",
      label: body?.attributes?.friendly_name || entityId,
    };
  } catch {
    return null;
  }
}

function getWsUrl(serverUrl) {
  const base = serverUrl.replace(/\/+$/, "");
  return base.replace(/^http/, "ws") + "/api/websocket";
}

function connectWebSocket(api) {
  if (ws) {
    try { ws.close(); } catch { /* empty */ }
    ws = null;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const tryConnect = async () => {
    const serverUrl = await api.storage.get("server_url");
    const token = await api.storage.get("token");
    if (!serverUrl || !token) return;

    const wsUrl = getWsUrl(serverUrl);
    console.log("[HA Plugin] Connecting to", wsUrl);

    try {
      ws = new WebSocket(wsUrl);
    } catch (err) {
      console.warn("[HA Plugin] WebSocket creation failed:", err);
      scheduleReconnect(api);
      return;
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleMessage(msg, token, api);
      } catch { /* empty */ }
    };

    ws.onerror = () => {
      console.warn("[HA Plugin] WebSocket error");
    };

    ws.onclose = () => {
      console.log("[HA Plugin] WebSocket closed");
      ws = null;
      scheduleReconnect(api);
    };
  };

  tryConnect();
}

function scheduleReconnect(api) {
  if (reconnectTimer) return;
  console.log(`[HA Plugin] Reconnecting in ${reconnectDelay}ms...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectWebSocket(api);
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
  }, reconnectDelay);
}

function handleMessage(msg, token, api) {
  switch (msg.type) {
    case "auth_required":
      ws.send(JSON.stringify({ type: "auth", access_token: token }));
      break;

    case "auth_ok":
      console.log("[HA Plugin] WebSocket authenticated");
      reconnectDelay = 1000;

      ws.send(JSON.stringify({
        id: msgId++,
        type: "subscribe_events",
        event_type: "state_changed",
      }));
      ws.send(JSON.stringify({
        id: msgId++,
        type: "get_states",
      }));
      break;

    case "auth_invalid":
      console.error("[HA Plugin] Auth failed:", msg.message);
      if (ws) { ws.close(); ws = null; }
      break;

    case "result":
      if (msg.success && Array.isArray(msg.result)) {
        for (const entity of msg.result) {
          stateCache.set(entity.entity_id, entity);
        }
        if (panelVisible) {
          pushAllCachedStates(api);
        }
      }
      break;

    case "event":
      if (msg.event?.event_type === "state_changed") {
        const { entity_id: entityId, new_state: newState } = msg.event.data;
        if (newState) {
          stateCache.set(entityId, newState);
        } else {
          stateCache.delete(entityId);
        }
        if (panelVisible && newState) {
          pushEntityState(entityId, newState, api);
        }
      }
      break;
  }
}

function pushEntityState(entityId, entity, api) {
  const subs = api.state.getSubscriptions();

  for (const { actionId, params } of subs.actions) {
    if (actionId === "ha-toggle" && params.entity_id === entityId) {
      api.state.pushButtonState(actionId, params, {
        active: entity.state === "on",
      });
    }
  }

  for (const { widgetType, params } of subs.widgets) {
    if (widgetType === "ha-sensor" && params.entity_id === entityId) {
      api.state.pushWidgetData(widgetType, params, {
        value: entity.state ?? "--",
        unit: entity.attributes?.unit_of_measurement || "",
        label: entity.attributes?.friendly_name || entityId,
      });
    }
  }
}

function pushAllCachedStates(api) {
  const subs = api.state.getSubscriptions();

  for (const { actionId, params } of subs.actions) {
    if (actionId === "ha-toggle" && params.entity_id) {
      const entity = stateCache.get(params.entity_id);
      if (entity) {
        api.state.pushButtonState(actionId, params, {
          active: entity.state === "on",
        });
      }
    }
  }

  for (const { widgetType, params } of subs.widgets) {
    if (widgetType === "ha-sensor" && params.entity_id) {
      const entity = stateCache.get(params.entity_id);
      if (entity) {
        api.state.pushWidgetData(widgetType, params, {
          value: entity.state ?? "--",
          unit: entity.attributes?.unit_of_measurement || "",
          label: entity.attributes?.friendly_name || params.entity_id,
        });
      }
    }
  }
}
