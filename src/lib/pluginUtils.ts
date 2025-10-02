import type { ActionType } from "../types";

export function isPluginActionType(actionType: ActionType): actionType is `plugin:${string}` {
  return actionType.startsWith("plugin:");
}

export function parsePluginActionId(actionType: ActionType): string {
  return actionType.slice("plugin:".length);
}
