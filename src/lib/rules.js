export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCELLATION_FULL_REFUND_HOURS = 2;

export const CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Maths',
  'Video Editing',
  'Fitness',
  'Writing',
];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const DURATIONS = [30, 60];

function generateId(prefix = 'SS') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function getBalance(state, memberId) {
  const sum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((acc, entry) => acc + entry.amount, 0);
  return STARTING_CREDITS + sum;
}

export function getLedgerSum(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((acc, entry) => acc + entry.amount, 0);
}

export function getActiveBookings(state, memberId) {
  return state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === 'Booked'
  );
}

export function getOfferRating(offer, bookings) {
  const newRatings = bookings
    .filter((b) => b.offerId === offer.id && b.rating !== null)
    .map((b) => b.rating);
  const totalCount = (offer.seedRatingCount || 0) + newRatings.length;
  if (totalCount === 0) return { average: 0, count: 0 };
  const totalSum =
    (offer.seedRatingSum || 0) + newRatings.reduce((a, b) => a + b, 0);
  return {
    average: Number((totalSum / totalCount).toFixed(1)),
    count: totalCount,
  };
}

export function getOpenSlotsCount(offer) {
  return offer.slots.filter((s) => !s.bookingId).length;
}

export function bookSlot(state, { learnerId, offerId, slotId }, now = Date.now()) {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Offer not found.' };
  }

  // 1. Own offer
  if (offer.mentorId === learnerId) {
    return { ok: false, error: "You can't book your own offer." };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Slot not found.' };
  }

  // 2. Slot taken
  if (slot.bookingId) {
    return { ok: false, error: 'This slot is already booked.' };
  }

  // 3. Slot in the past
  const slotStart = new Date(slot.startTime).getTime();
  if (slotStart <= now) {
    return { ok: false, error: 'This slot has already started or passed.' };
  }

  // 4. 3 active bookings
  const activeBookings = getActiveBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return { ok: false, error: 'Booking limit reached (max 3 active).' };
  }

  // 5. Overlap with learner's other Booked session
  const slotEnd = slotStart + offer.duration * 60 * 1000;
  for (const existing of activeBookings) {
    const existingOffer = state.offers.find((o) => o.id === existing.offerId);
    const existingSlot = existingOffer?.slots.find(
      (s) => s.id === existing.slotId
    );
    if (existingOffer && existingSlot) {
      const otherStart = new Date(existingSlot.startTime).getTime();
      const otherEnd = otherStart + existingOffer.duration * 60 * 1000;
      if (slotStart < otherEnd && otherStart < slotEnd) {
        return {
          ok: false,
          error: 'You already have a session at this time.',
        };
      }
    }
  }

  // 6. Not enough credits
  const balance = getBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits. You need ${offer.cost}, you have ${balance}.`,
    };
  }

  const bookingId = generateId('SS');
  const nowIso = new Date(now).toISOString();

  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    status: 'Booked',
    cost: offer.cost,
    rating: null,
    createdAt: nowIso,
  };

  const newLedgerEntry = {
    id: generateId('LED'),
    memberId: learnerId,
    type: 'booking',
    amount: -offer.cost,
    bookingId,
    offerTitle: offer.title,
    date: nowIso,
  };

  const newState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === offer.id
        ? {
            ...o,
            slots: o.slots.map((s) =>
              s.id === slot.id ? { ...s, bookingId } : s
            ),
          }
        : o
    ),
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
  };

  return { ok: true, data: { state: newState, booking: newBooking } };
}

export function getCancellationRefund(booking, slotStartMs, now = Date.now()) {
  const hoursUntilStart = (slotStartMs - now) / (1000 * 60 * 60);
  if (hoursUntilStart >= CANCELLATION_FULL_REFUND_HOURS) {
    return booking.cost;
  }
  return Math.floor(booking.cost * 0.5);
}

export function cancelBooking(state, { bookingId, memberId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'You can only cancel your own bookings.' };
  }
  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: 'Only upcoming booked sessions can be cancelled.',
    };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const slot = offer?.slots.find((s) => s.id === booking.slotId);
  const slotStartMs = slot ? new Date(slot.startTime).getTime() : now;
  const refund = getCancellationRefund(booking, slotStartMs, now);
  const nowIso = new Date(now).toISOString();

  const newLedger = [...state.ledger];
  if (refund > 0) {
    newLedger.unshift({
      id: generateId('LED'),
      memberId: booking.learnerId,
      type: 'refund',
      amount: refund,
      bookingId: booking.id,
      offerTitle: offer ? offer.title : 'Session',
      date: nowIso,
    });
  }

  const newState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === booking.offerId
        ? {
            ...o,
            slots: o.slots.map((s) =>
              s.id === booking.slotId ? { ...s, bookingId: null } : s
            ),
          }
        : o
    ),
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, status: 'Cancelled' } : b
    ),
    ledger: newLedger,
  };

  return { ok: true, data: { state: newState, refund } };
}

export function completeBooking(state, { bookingId, mentorId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  if (!offer || offer.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor can complete this session.' };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Cancelled sessions cannot be marked completed.',
    };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already completed.' };
  }

  const slot = offer.slots.find((s) => s.id === booking.slotId);
  const slotStartMs = slot ? new Date(slot.startTime).getTime() : 0;
  if (now < slotStartMs) {
    return {
      ok: false,
      error: 'You can only complete a session after its start time.',
    };
  }

  const nowIso = new Date(now).toISOString();
  const earningEntry = {
    id: generateId('LED'),
    memberId: mentorId,
    type: 'earning',
    amount: booking.cost,
    bookingId: booking.id,
    offerTitle: offer.title,
    date: nowIso,
  };

  const newState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, status: 'Completed' } : b
    ),
    ledger: [earningEntry, ...state.ledger],
  };

  return { ok: true, data: { state: newState, earned: booking.cost } };
}

export function rateBooking(state, { bookingId, learnerId, rating }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'You can only rate completed sessions.' };
  }
  if (booking.rating !== null) {
    return { ok: false, error: 'You have already rated this session.' };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Rating must be between 1 and 5.' };
  }

  const newState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, rating } : b
    ),
  };

  return { ok: true, data: { state: newState, rating } };
}

export function createOffer(
  state,
  { mentorId, title, description, category, level, duration, cost, slots },
  now = Date.now()
) {
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();

  if (!cleanTitle) {
    return { ok: false, error: 'Title is required.' };
  }
  if (!cleanDesc || cleanDesc.length < 10) {
    return {
      ok: false,
      error: 'Please write a short description (at least 10 characters).',
    };
  }
  if (!CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid category.' };
  }
  if (!LEVELS.includes(level)) {
    return { ok: false, error: 'Please select a valid level.' };
  }
  const numDuration = Number(duration);
  if (!DURATIONS.includes(numDuration)) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }
  const numCost = Number(cost);
  if (!Number.isInteger(numCost) || numCost < 1 || numCost > 5) {
    return { ok: false, error: 'Cost must be a whole number from 1 to 5.' };
  }
  if (!Array.isArray(slots) || slots.length === 0) {
    return { ok: false, error: 'Add at least one future time slot.' };
  }

  const parsedSlots = [];
  for (const raw of slots) {
    const startMs = new Date(raw).getTime();
    if (Number.isNaN(startMs)) {
      return { ok: false, error: 'One of the time slots is invalid.' };
    }
    if (startMs <= now) {
      return { ok: false, error: 'All time slots must be in the future.' };
    }
    const endMs = startMs + numDuration * 60 * 1000;
    for (const prev of parsedSlots) {
      if (startMs === prev.startMs) {
        return { ok: false, error: 'Duplicate time slots are not allowed.' };
      }
      if (startMs < prev.endMs && prev.startMs < endMs) {
        return {
          ok: false,
          error: 'Time slots on the same offer cannot overlap.',
        };
      }
    }
    parsedSlots.push({
      id: generateId('SLT'),
      startTime: new Date(startMs).toISOString(),
      bookingId: null,
      startMs,
      endMs,
    });
  }

  const newOffer = {
    id: generateId('OFR'),
    title: cleanTitle,
    description: cleanDesc,
    mentorId,
    category,
    level,
    duration: numDuration,
    cost: numCost,
    seedRatingSum: 0,
    seedRatingCount: 0,
    slots: parsedSlots
      .sort((a, b) => a.startMs - b.startMs)
      .map(({ id, startTime, bookingId }) => ({ id, startTime, bookingId })),
  };

  const newState = {
    ...state,
    offers: [newOffer, ...state.offers],
  };

  return { ok: true, data: { state: newState, offer: newOffer } };
}
