import test from 'node:test';
import assert from 'node:assert/strict';
import { whereabouts } from '../src/client/ui/whereabouts.js';
import { ELEVATOR, ELEVATOR_CAR, MEETING_TABLE, WING, wingRowZ } from '../src/shared/layout.js';
import type { PeerInfo } from '../src/shared/protocol.js';

function peer(x: number, z: number, floor?: string, y = 0): PeerInfo {
  return { id: 'p', name: 'P', color: '#fff', look: { skin: 0, hair: 0, style: 0 }, x, y, z, rotY: 0, moving: false, voice: false, muted: false, sharing: false, floor };
}

test('the rooms of the office have their own words, and the open floor none', () => {
  assert.equal(whereabouts(peer(MEETING_TABLE.x, MEETING_TABLE.z, 'agent-office')), '🤝 in the meeting room');
  assert.equal(whereabouts(peer(12, 0, 'agent-office')), '🛋️ in the lounge');
  assert.equal(whereabouts(peer(-14, 11.5, 'agent-office')), '☕ in the kitchen');
  assert.equal(whereabouts(peer(ELEVATOR.x, (ELEVATOR_CAR.minZ + ELEVATOR_CAR.maxZ) / 2, 'agent-office')), '🛗 in the elevator');
  assert.equal(whereabouts(peer((WING.minX + WING.maxX) / 2, wingRowZ(1), 'agent-office')), '🏗️ in the back office');
  assert.equal(whereabouts(peer(0, 0, 'agent-office')), undefined);
});

test('someone on the phone view is on the phone view, unless they have something open', () => {
  assert.equal(whereabouts({ ...peer(0, 0, 'agent-office'), lite: true }), '📱 on the phone view');
  assert.equal(whereabouts({ ...peer(0, 0, 'agent-office'), lite: true, doing: "💻 in Pixel's terminal" }), "💻 in Pixel's terminal");
});
