import { icons as lucideIcons } from "lucide-react";
import * as tablerIcons from "@tabler/icons-react";
import type { ComponentType } from "react";

export type IconSource = "lucide" | "tabler";

export interface IconEntry {
  name: string;
  component: ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
  source: IconSource;
}

const TABLER_PREFIX = "tabler:";

// Build tabler lookup: only entries starting with "Icon" that are components
const tablerLookup: Record<string, ComponentType<any>> = {};
for (const [key, value] of Object.entries(tablerIcons)) {
  if (key.startsWith("Icon") && typeof value === "function" && key !== "IconoirProvider") {
    tablerLookup[key] = value as ComponentType<any>;
  }
}

/**
 * Resolve a stored icon name to its React component.
 * - Unprefixed names (e.g. "Zap") resolve to lucide icons (backward compatible)
 * - "tabler:IconHome" resolves to tabler icons
 */
export function getIcon(
  name: string,
): ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }> | undefined {
  if (name.startsWith(TABLER_PREFIX)) {
    const tablerName = name.slice(TABLER_PREFIX.length);
    return tablerLookup[tablerName];
  }
  return lucideIcons[name as keyof typeof lucideIcons];
}

// Cached icon list
let _allIcons: IconEntry[] | null = null;

/**
 * Get all available icons from both libraries for the IconPicker.
 */
export function getAllIcons(): IconEntry[] {
  if (_allIcons) return _allIcons;

  const entries: IconEntry[] = [];

  // Lucide icons (unprefixed)
  for (const [name, component] of Object.entries(lucideIcons)) {
    entries.push({ name, component, source: "lucide" });
  }

  // Tabler icons (prefixed)
  for (const [name, component] of Object.entries(tablerLookup)) {
    entries.push({ name: `${TABLER_PREFIX}${name}`, component, source: "tabler" });
  }

  _allIcons = entries;
  return entries;
}

/**
 * Get the display name for an icon (strips prefix for UI).
 */
export function getIconDisplayName(name: string): string {
  if (name.startsWith(TABLER_PREFIX)) {
    return name.slice(TABLER_PREFIX.length);
  }
  return name;
}
