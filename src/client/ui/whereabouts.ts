import { FLOOR, MEETING_ROOM, WING, inElevator, inWing } from '../../shared/layout';
import type { PeerInfo } from '../../shared/protocol';

/**
 * What a teammate is up to, for the line under their name tag and in the sidebar: whatever they have
 * open ("💻 in Pixel's terminal", "🔀 reading PR #12"), else somewhere worth saying they are ("🤝 in
 * the meeting room", "🛋️ in the lounge"). Nothing while they're just walking around the office.
 */
export function whereabouts(p: PeerInfo): string | undefined {
  if (p.doing) return p.doing;
  // Not standing anywhere: in on the phone view (/lite).
  if (p.lite) return '📱 on the phone view';
  if (p.y > -1 && inWing(p.x, p.z, WING.rows)) return '🏗️ in the back office';
  if (p.x < FLOOR.minX || p.x > FLOOR.maxX || p.z < FLOOR.minZ || p.z > FLOOR.maxZ) return '🚶 outside';
  if (inElevator(p.x, p.z)) return '🛗 in the elevator';
  if (p.x > MEETING_ROOM.minX && p.z > MEETING_ROOM.minZ) return '🤝 in the meeting room';
  if (p.x > 9.2 && p.x < 15.4 && p.z > -3.4 && p.z < 4) return '🛋️ in the lounge';
  if (p.x < -10 && p.z > 10) return '☕ in the kitchen';
  return undefined;
}
