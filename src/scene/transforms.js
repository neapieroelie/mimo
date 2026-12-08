// Converts a placement record into a world position + rotation (the room is centred on the origin).
import { furnitureById } from '../config/assets.js';
import { ROOM } from '../config/room.js';
import { worldOf } from '../game/logic/placement.js';

const RAD = Math.PI / 180;

export function placementTransform(p, placed, room = ROOM) {
  const item = furnitureById[p.itemId];
  if (!item) return null;

  if (p.layer === 'wall') {
    const y = item.wallHeight ?? 1;
    if (p.wall === 'left') return { position: [-room.cols / 2, y, p.along - room.rows / 2], rotY: Math.PI / 2 };
    return { position: [p.along - room.cols / 2, y, -room.rows / 2], rotY: 0 };
  }

  if (p.layer === 'surface') {
    const host = placed.find((h) => h.uid === p.surfaceOf);
    const s = (host && furnitureById[host.itemId]?.surface) || { height: 0 };
    const { pos, deg } = worldOf(p, placed);
    return { position: [pos[0] - room.cols / 2, s.height, pos[1] - room.rows / 2], rotY: deg * RAD };
  }

  return { position: [p.pos[0] - room.cols / 2, p.layer === 'rug' ? 0.003 : 0, p.pos[1] - room.rows / 2], rotY: (p.deg || 0) * RAD };
}

/** Plan coords (metres from the back-left corner) → world. */
export function planToWorld([x, z], room = ROOM) {
  return [x - room.cols / 2, z - room.rows / 2];
}
export const cellToWorld = planToWorld;
