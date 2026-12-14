import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handFan, backFan, seatSlots, discardTilt, HAND_SCROLL_FROM } from '../src/ui/layout.js';

test('leque da mão: posições simétricas de −0,5 a 0,5', () => {
  const fan = handFan(5);
  assert.equal(fan.scroll, false);
  assert.deepEqual(fan.positions, [-0.5, -0.25, 0, 0.25, 0.5]);
});

test('uma carta só fica no meio', () => {
  assert.deepEqual(handFan(1).positions, [0]);
});

test('com muitas cartas o leque vira fileira com rolagem', () => {
  const fan = handFan(HAND_SCROLL_FROM);
  assert.equal(fan.scroll, true);
  assert.ok(fan.positions.every((t) => t === 0));
  assert.equal(handFan(HAND_SCROLL_FROM - 1).scroll, false);
});

test('leque de versos dos bots: até 5 cartas, abertas de −20° a 20°', () => {
  assert.deepEqual(backFan(3), [-20, 0, 20]);
  assert.equal(backFan(14).length, 5);
  assert.deepEqual(backFan(1), [0]);
  assert.deepEqual(backFan(0), []);
});

test('lugares na mesa seguem o sentido horário a partir de quem joga embaixo', () => {
  assert.deepEqual(seatSlots(3), ['left', 'top', 'right']);
  assert.deepEqual(seatSlots(2), ['top-left', 'top-right']);
  assert.deepEqual(seatSlots(1), ['top']);
});

test('inclinação do descarte é estável para a mesma carta e fica no limite', () => {
  assert.equal(discardTilt('C-07'), discardTilt('C-07'));
  const tilts = Array.from({ length: 40 }, (_, i) => discardTilt(`C-${i}`));
  assert.ok(tilts.every((deg) => deg >= -14 && deg <= 14));
  assert.ok(new Set(tilts).size > 5);
});
