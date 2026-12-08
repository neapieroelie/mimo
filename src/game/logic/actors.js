// Where the character and pet idle: their preferred spot (a fraction of the
// room's size), or the nearest free point. Plan coords (metres from the back-left corner).
import { ACTOR_SPOTS, ROOM } from '../../config/room.js';
import { blockedSet, nearestFreePoint } from './movement.js';

export function actorPositions(placed, room = ROOM) {
  const blocked = blockedSet(placed, room);
  const spot = (f) => {
    const w = nearestFreePoint([f[0] * room.cols - room.cols / 2, f[1] * room.rows - room.rows / 2], blocked, room);
    return [w[0] + room.cols / 2, w[1] + room.rows / 2];
  };
  const character = spot(ACTOR_SPOTS.character);
  const pet = spot(ACTOR_SPOTS.pet);
  return { character, pet, points: [character, pet] };
}
