const colorSchemes: Record<string, string[]> = {
  BuPu: ["#edf8fb", "#bfd3e6", "#9ebcda", "#8c96c6", "#8856a7", "#810f7c"],
  Blues: ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"],
  YlGnBu: ["#ffffd9", "#c7e9b4", "#7fcdbb", "#41b6c4", "#225ea8"],
  OrRd: ["#fef0d9", "#fdcc8a", "#fc8d59", "#e34a33", "#b30000"],
  Greys: ["#f7f7f7", "#cccccc", "#969696", "#636363", "#252525"]
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const value = (r << 16) | (g << 8) | b;
  return `#${value.toString(16).padStart(6, "0")}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function resolveColorScheme(name: string): string[] {
  return colorSchemes[name] ?? colorSchemes.BuPu;
}

export function sampleColor(value: number, min: number, max: number, schemeName: string): string {
  if (!Number.isFinite(value) || min === max) {
    const fallback = resolveColorScheme(schemeName);
    return fallback[Math.floor(fallback.length / 2)];
  }

  const colors = resolveColorScheme(schemeName);
  const t = clamp((value - min) / (max - min), 0, 1);
  const scaled = t * (colors.length - 1);
  const lowerIndex = Math.floor(scaled);
  const upperIndex = Math.min(colors.length - 1, lowerIndex + 1);
  const mix = scaled - lowerIndex;
  const lower = hexToRgb(colors[lowerIndex]);
  const upper = hexToRgb(colors[upperIndex]);

  return rgbToHex(
    Math.round(lerp(lower[0], upper[0], mix)),
    Math.round(lerp(lower[1], upper[1], mix)),
    Math.round(lerp(lower[2], upper[2], mix))
  );
}
