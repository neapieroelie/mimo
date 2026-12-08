// Optional URL remapping for hosts that serve 3D models from a separate
// asset store (used for the Claude artifact build only: VITE_ASSET_MAP=1).
// Normal builds load models straight from public/assets, so this is a no-op.
let map = null;

export async function loadAssetMap() {
  if (!import.meta.env?.VITE_ASSET_MAP) return;
  try {
    const r = await fetch('./model-map.json');
    if (r.ok) map = await r.json();
  } catch { /* fall back to plain paths */ }
}

export function resolveAsset(file) {
  if (!map || !file) return file;
  const key = file.replace(/^(\.\/|\/)/, '');
  return map[key] || file;
}
