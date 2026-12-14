import React, { createContext, useContext, useEffect, useReducer, useState, useCallback } from 'react';
import { createSeedData, SCHEMA_VERSION } from './seed.js';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  rateBooking,
  createOffer,
  getBalance,
  getActiveBookings,
} from './rules.js';

const STORAGE_KEY = 'skillswap_state_v1';
const THEME_KEY = 'skillswap_theme_v1';
export const THEMES = ['sky', 'night'];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.schemaVersion !== SCHEMA_VERSION ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers)
    ) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (THEMES.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'sky';
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;
    case 'SWITCH_MEMBER':
      return { ...state, activeMemberId: action.memberId };
    case 'RESET_DEMO':
      return createSeedData();
    default:
      return state;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, loadState);
  const [theme, setThemeState] = useState(getInitialTheme);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    if (THEMES.includes(nextTheme)) {
      setThemeState(nextTheme);
    }
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const balance = getBalance(state, activeMember.id);
  const activeBookings = getActiveBookings(state, activeMember.id);

  const actions = {
    switchMember: (memberId) => {
      dispatch({ type: 'SWITCH_MEMBER', memberId });
      const m = state.members.find((x) => x.id === memberId);
      if (m) addToast(`Switched to ${m.name}`, 'info');
    },
    resetDemo: () => {
      dispatch({ type: 'RESET_DEMO' });
      addToast('Demo data reset to fresh seed state.', 'success');
    },
    book: (offerId, slotId) => {
      const res = bookSlot(state, {
        learnerId: activeMember.id,
        offerId,
        slotId,
      });
      if (!res.ok) {
        addToast(res.error, 'error');
        return res;
      }
      dispatch({ type: 'SET_STATE', payload: res.data.state });
      addToast(`Booked! Confirmation ${res.data.booking.id}`, 'success');
      return res;
    },
    cancel: (bookingId) => {
      const res = cancelBooking(state, {
        bookingId,
        memberId: activeMember.id,
      });
      if (!res.ok) {
        addToast(res.error, 'error');
        return res;
      }
      dispatch({ type: 'SET_STATE', payload: res.data.state });
      addToast(
        `Session cancelled. ${res.data.refund} credit${res.data.refund === 1 ? '' : 's'} refunded.`,
        'success'
      );
      return res;
    },
    complete: (bookingId) => {
      const res = completeBooking(state, {
        bookingId,
        mentorId: activeMember.id,
      });
      if (!res.ok) {
        addToast(res.error, 'error');
        return res;
      }
      dispatch({ type: 'SET_STATE', payload: res.data.state });
      addToast(
        `Session completed! You earned ${res.data.earned} credit${res.data.earned === 1 ? '' : 's'}.`,
        'success'
      );
      return res;
    },
    rate: (bookingId, rating) => {
      const res = rateBooking(state, {
        bookingId,
        learnerId: activeMember.id,
        rating,
      });
      if (!res.ok) {
        addToast(res.error, 'error');
        return res;
      }
      dispatch({ type: 'SET_STATE', payload: res.data.state });
      addToast(`Thanks! Rated ${rating}/5.`, 'success');
      return res;
    },
    createOffer: (payload) => {
      const res = createOffer(state, {
        ...payload,
        mentorId: activeMember.id,
      });
      if (!res.ok) {
        addToast(res.error, 'error');
        return res;
      }
      dispatch({ type: 'SET_STATE', payload: res.data.state });
      addToast(`Published "${res.data.offer.title}"!`, 'success');
      return res;
    },
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        activeMember,
        balance,
        activeBookings,
        theme,
        setTheme,
        toasts,
        addToast,
        dismissToast,
        actions,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
