import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTING_CREDITS,
  getBalance,
  getLedgerSum,
  getOfferRating,
  bookSlot,
  cancelBooking,
  completeBooking,
  rateBooking,
  createOffer,
} from './rules.js';
import { createSeedData } from './seed.js';

function assertAllBalancesReconcile(state) {
  for (const m of state.members) {
    assert.equal(
      getBalance(state, m.id),
      STARTING_CREDITS + getLedgerSum(state, m.id),
      `Balance mismatch for ${m.id}`
    );
  }
}

test('Seed data balances reconcile with ledger', () => {
  const now = Date.now();
  const state = createSeedData(now);
  assertAllBalancesReconcile(state);
});

test('Book a 3-credit session with 10 credits -> balance 7, ledger entry added', () => {
  const now = Date.now();
  const state = createSeedData(now);
  // m5 has 10 credits (no seeded bookings)
  assert.equal(getBalance(state, 'm5'), 10);
  const res = bookSlot(state, { learnerId: 'm5', offerId: 'o1', slotId: 's1-2' }, now);
  assert.equal(res.ok, true);
  assert.equal(getBalance(res.data.state, 'm5'), 7);
  assertAllBalancesReconcile(res.data.state);
});

test('Book a 5-credit session with 4 credits -> blocked', () => {
  const now = Date.now();
  let state = createSeedData(now);
  // m2 has 10 - 4 - 3 = 3 credits
  assert.equal(getBalance(state, 'm2'), 3);
  const res = bookSlot(state, { learnerId: 'm2', offerId: 'o10', slotId: 's10-1' }, now);
  assert.equal(res.ok, false);
  assert.match(res.error, /Not enough credits/);
});

test('Book your own offer -> blocked', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const res = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1-2' }, now);
  assert.equal(res.ok, false);
  assert.equal(res.error, "You can't book your own offer.");
});

test('Book a slot already taken by someone else -> blocked', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const res = bookSlot(state, { learnerId: 'm5', offerId: 'o4', slotId: 's4-2' }, now);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'This slot is already booked.');
});

test('Hold 3 active bookings, try a 4th -> blocked', () => {
  const now = Date.now();
  let state = createSeedData(now);
  // m5 has 0 active bookings; give m5 3 cheap bookings (o5 cost 2, o13 cost 1, o3 cost 2)
  let r = bookSlot(state, { learnerId: 'm5', offerId: 'o5', slotId: 's5-2' }, now);
  assert.equal(r.ok, true);
  state = r.data.state;
  r = bookSlot(state, { learnerId: 'm5', offerId: 'o13', slotId: 's13-1' }, now);
  assert.equal(r.ok, true);
  state = r.data.state;
  r = bookSlot(state, { learnerId: 'm5', offerId: 'o3', slotId: 's3-1' }, now);
  assert.equal(r.ok, true);
  state = r.data.state;

  const r4 = bookSlot(state, { learnerId: 'm5', offerId: 'o11', slotId: 's11-1' }, now);
  assert.equal(r4.ok, false);
  assert.equal(r4.error, 'Booking limit reached (max 3 active).');
});

test('Book two overlapping sessions -> second blocked', () => {
  const now = Date.now();
  const state = createSeedData(now);
  // m1 already has SS-5HR001 on o2 s2-2 (5h30m, 60m). o4 s4-1 is at 5h45m (overlaps!)
  const res = bookSlot(state, { learnerId: 'm1', offerId: 'o4', slotId: 's4-1' }, now);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'You already have a session at this time.');
});

test('Book a past slot -> blocked', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const res = bookSlot(state, { learnerId: 'm5', offerId: 'o2', slotId: 's2-4' }, now);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'This slot has already started or passed.');
});

test('Cancel 5h before (cost 3) -> refund 3, slot reopens', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const beforeBal = getBalance(state, 'm1');
  const res = cancelBooking(state, { bookingId: 'SS-5HR001', memberId: 'm1' }, now);
  assert.equal(res.ok, true);
  assert.equal(res.data.refund, 3);
  assert.equal(getBalance(res.data.state, 'm1'), beforeBal + 3);
  const slot = res.data.state.offers.find((o) => o.id === 'o2').slots.find((s) => s.id === 's2-2');
  assert.equal(slot.bookingId, null);
  assertAllBalancesReconcile(res.data.state);
});

test('Cancel 90m before (cost 3) -> refund 1 (50% rounded down)', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const beforeBal = getBalance(state, 'm1');
  const res = cancelBooking(state, { bookingId: 'SS-90MIN1', memberId: 'm1' }, now);
  assert.equal(res.ok, true);
  assert.equal(res.data.refund, 1);
  assert.equal(getBalance(res.data.state, 'm1'), beforeBal + 1);
  assertAllBalancesReconcile(res.data.state);
});

test('Cancel a Completed session -> not allowed', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const res = cancelBooking(state, { bookingId: 'SS-DONE01', memberId: 'm2' }, now);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Only upcoming booked sessions can be cancelled.');
});

test('Mentor completes before start -> not allowed; after start -> mentor balance increases', () => {
  const now = Date.now();
  const state = createSeedData(now);
  // SS-90MIN1 is on o2 (mentor m2) and starts in 90m
  const early = completeBooking(state, { bookingId: 'SS-90MIN1', mentorId: 'm2' }, now);
  assert.equal(early.ok, false);
  assert.equal(early.error, 'You can only complete a session after its start time.');

  // SS-PAST01 is on o1 (mentor m1) and started 2h ago
  const m1Before = getBalance(state, 'm1');
  const ok = completeBooking(state, { bookingId: 'SS-PAST01', mentorId: 'm1' }, now);
  assert.equal(ok.ok, true);
  assert.equal(getBalance(ok.data.state, 'm1'), m1Before + 3);
  assertAllBalancesReconcile(ok.data.state);
});

test('Mentor tries to complete a Cancelled session -> not allowed', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const c = cancelBooking(state, { bookingId: 'SS-90MIN1', memberId: 'm1' }, now);
  assert.equal(c.ok, true);
  const comp = completeBooking(c.data.state, { bookingId: 'SS-90MIN1', mentorId: 'm2' }, now + 3 * 3600 * 1000);
  assert.equal(comp.ok, false);
  assert.equal(comp.error, 'Cancelled sessions cannot be marked completed.');
});

test('Rate a completed session twice -> second blocked; average updates after first', () => {
  const now = Date.now();
  let state = createSeedData(now);
  // Complete SS-PAST01 (o1, learner m3)
  const comp = completeBooking(state, { bookingId: 'SS-PAST01', mentorId: 'm1' }, now);
  state = comp.data.state;
  const beforeRating = getOfferRating(state.offers.find((o) => o.id === 'o1'), state.bookings);

  const r1 = rateBooking(state, { bookingId: 'SS-PAST01', learnerId: 'm3', rating: 5 });
  assert.equal(r1.ok, true);
  state = r1.data.state;
  const afterRating = getOfferRating(state.offers.find((o) => o.id === 'o1'), state.bookings);
  assert.equal(afterRating.count, beforeRating.count + 1);

  const r2 = rateBooking(state, { bookingId: 'SS-PAST01', learnerId: 'm3', rating: 4 });
  assert.equal(r2.ok, false);
  assert.equal(r2.error, 'You have already rated this session.');
});

test('Create an offer with no time slot -> rejected with error', () => {
  const now = Date.now();
  const state = createSeedData(now);
  const res = createOffer(
    state,
    {
      mentorId: 'm1',
      title: 'Test Skill',
      description: 'A real description for testing.',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      slots: [],
    },
    now
  );
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Add at least one future time slot.');
});
