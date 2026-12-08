import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  isItemSaved,
  parseSavedItems,
  toggleSavedItem,
  type AppCityFilter,
  type SavedItemKind,
  type SavedStudioItem,
} from '../utils/studioApp';
import type { DivisionSlug } from '../shared/types';

const CITY_STORAGE_KEY = 'thrillz_studio_city_v1';
const SAVED_STORAGE_KEY = 'thrillz_studio_saved_v1';

interface QuickBriefPrefill {
  division?: DivisionSlug;
  notes?: string;
}

interface StudioAppContextValue {
  selectedCity: AppCityFilter;
  setSelectedCity: (city: AppCityFilter) => void;
  savedItems: SavedStudioItem[];
  isSaved: (kind: SavedItemKind, id: string) => boolean;
  toggleSaved: (item: Omit<SavedStudioItem, 'savedAt'>) => void;
  removeSaved: (kind: SavedItemKind, id: string) => void;
  clearSaved: () => void;
  savedDrawerOpen: boolean;
  setSavedDrawerOpen: (open: boolean) => void;
  briefModalOpen: boolean;
  briefPrefill: QuickBriefPrefill;
  openBriefModal: (prefill?: QuickBriefPrefill) => void;
  closeBriefModal: () => void;
}

const StudioAppContext = createContext<StudioAppContextValue | undefined>(undefined);

function readStoredCity(): AppCityFilter {
  if (typeof window === 'undefined') return 'All Delta';
  try {
    const raw = window.localStorage.getItem(CITY_STORAGE_KEY);
    return raw && raw.trim() ? raw : 'All Delta';
  } catch {
    return 'All Delta';
  }
}

function readStoredSaved(): SavedStudioItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseSavedItems(window.localStorage.getItem(SAVED_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function StudioAppProvider({ children }: { children: React.ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<AppCityFilter>(readStoredCity);
  const [savedItems, setSavedItems] = useState<SavedStudioItem[]>(readStoredSaved);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [briefPrefill, setBriefPrefill] = useState<QuickBriefPrefill>({});

  const setSelectedCity = useCallback((city: AppCityFilter) => {
    setSelectedCityState(city);
    try {
      window.localStorage.setItem(CITY_STORAGE_KEY, city);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [savedItems]);

  const isSaved = useCallback(
    (kind: SavedItemKind, id: string) => isItemSaved(savedItems, kind, id),
    [savedItems]
  );

  const toggleSaved = useCallback((item: Omit<SavedStudioItem, 'savedAt'>) => {
    setSavedItems((prev) => toggleSavedItem(prev, item));
  }, []);

  const removeSaved = useCallback((kind: SavedItemKind, id: string) => {
    setSavedItems((prev) => prev.filter((entry) => !(entry.kind === kind && entry.id === id)));
  }, []);

  const clearSaved = useCallback(() => {
    setSavedItems([]);
  }, []);

  const openBriefModal = useCallback((prefill?: QuickBriefPrefill) => {
    setBriefPrefill(prefill || {});
    setSavedDrawerOpen(false);
    setBriefModalOpen(true);
  }, []);

  const closeBriefModal = useCallback(() => {
    setBriefModalOpen(false);
  }, []);

  return (
    <StudioAppContext.Provider
      value={{
        selectedCity,
        setSelectedCity,
        savedItems,
        isSaved,
        toggleSaved,
        removeSaved,
        clearSaved,
        savedDrawerOpen,
        setSavedDrawerOpen,
        briefModalOpen,
        briefPrefill,
        openBriefModal,
        closeBriefModal,
      }}
    >
      {children}
    </StudioAppContext.Provider>
  );
}

export function useStudioApp() {
  const ctx = useContext(StudioAppContext);
  if (!ctx) {
    throw new Error('useStudioApp must be used inside StudioAppProvider');
  }
  return ctx;
}
