// Going through a door: fade out, swap the room's things, put the character at
// the matching door of the new room, fade in.
import { useGame } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { DOOR, roomById } from '../config/rooms.js';
import { levelForPoints } from '../game/logic/progression.js';
import { roomObstacles, isRoomUnlocked, entryDoor, arrivalFor, doorApproachPoint, doorsFor, neighbours } from '../game/logic/rooms.js';
import { blockedSet, findPath } from '../game/logic/movement.js';
import { ROOM } from '../config/room.js';
import { actor, walkTo } from './actorState.js';

const unlocked = (roomId) => isRoomUnlocked(roomId, levelForPoints(useGame.getState().lifetimePoints));

export function lockedMessage(roomId) {
  const r = roomById[roomId];
  return `The ${r.name} opens at level ${r.level}`;
}

/** Tapped a door: walk up to it (or say it's locked). */
export function walkToDoor(door) {
  if (!unlocked(door.to)) { useUI.getState().toast(lockedMessage(door.to)); return; }
  const to = doorApproachPoint(door);
  walkTo(findPath(actor.pos, to, blockedSet(useGame.getState().placed, ROOM, roomObstacles(useGame.getState().currentRoom))), to);
}

/** Called every frame while the character stands in a door's threshold. */
export function stepIntoDoor(door) {
  if (actor.travelling) return;
  if (!unlocked(door.to)) {
    if (actor.lockedNoticeFor !== door.to) { actor.lockedNoticeFor = door.to; useUI.getState().toast(lockedMessage(door.to)); }
    return;
  }
  actor.travelling = true;
  actor.path = null; actor.target = null; actor.keys.clear(); actor.stick = [0, 0];
  useUI.getState().setFade(true);
  setTimeout(() => {
    const from = useGame.getState().currentRoom;
    if (useGame.getState().switchRoom(door.to)) {
      const { pos, facing } = arrivalFor(entryDoor(door.to, from));
      actor.pos = pos;
      actor.facing = facing;
      actor.look.yaw = facing;
      actor.look.pitch = -0.08;
      actor.y = 0; actor.vy = 0; actor.grounded = true;
      actor.petTeleport = true;
    }
    useUI.getState().setFade(false);
    setTimeout(() => { actor.travelling = false; }, DOOR.fadeMs);
  }, DOOR.fadeMs);
}

/** Leaving a threshold resets the "this door is locked" notice. */
export function clearLockedNotice() { actor.lockedNoticeFor = null; }

/**
 * Head for any room: the first door on the way there, through open rooms only.
 * Returns false if there is no open way.
 */
export function headTo(roomId) {
  const here = useGame.getState().currentRoom;
  if (roomId === here) return true;
  if (!unlocked(roomId)) { useUI.getState().toast(lockedMessage(roomId)); return false; }
  const prev = { [here]: null };
  const queue = [here];
  while (queue.length) {
    const r = queue.shift();
    for (const n of neighbours(r)) {
      if (n in prev || !unlocked(n)) continue;
      prev[n] = r;
      queue.push(n);
    }
  }
  if (!(roomId in prev)) return false;
  let step = roomId;
  while (prev[step] !== here) step = prev[step];
  const door = doorsFor(here).find((d) => d.to === step);
  if (door) walkToDoor(door);
  return !!door;
}

export { doorsFor };

// for automated checks: the current room's doors (world coords)
if (typeof window !== 'undefined') window.__mimoDoors = () => doorsFor(useGame.getState().currentRoom);
