import React, { createContext, useContext, useState, useEffect } from 'react';
import { Exercise, INITIAL_EXERCISES, GenerationSettings, DEFAULT_SETTINGS, LessonRecord, normalizeElement } from './types';

const STORAGE_KEY_DB = 'aquawalk-db-v1';
const STORAGE_KEY_SETTINGS = 'aquawalk-settings-v1';
const STORAGE_KEY_HISTORY = 'aquawalk-history-v1';
const STORAGE_KEY_FAVORITES = 'aquawalk-favorites-v1';

interface AppContextType {
  exercises: Exercise[];
  settings: GenerationSettings;
  lessonHistory: LessonRecord[];
  favoriteIds: string[];
  setSettings: (s: GenerationSettings) => void;
  addExercise: (e: Omit<Exercise, 'id'>) => void;
  updateExercise: (id: string, e: Partial<Exercise>) => void;
  deleteExercise: (id: string) => void;
  resetDB: () => void;
  importExercises: (data: Exercise[]) => void;
  addLessonRecord: (record: LessonRecord) => void;
  updateLessonRecord: (id: string, record: Partial<LessonRecord>) => void;
  deleteLessonRecord: (id: string) => void;
  importHistory: (data: LessonRecord[]) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [exercises, setExercises] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS);
  const [lessonHistory, setLessonHistory] = useState<LessonRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedDB = localStorage.getItem(STORAGE_KEY_DB);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    const savedHistory = localStorage.getItem(STORAGE_KEY_HISTORY);
    const savedFavorites = localStorage.getItem(STORAGE_KEY_FAVORITES);

    if (savedDB) {
      try {
        const parsedDB = JSON.parse(savedDB);
        // Force normalization on load
        const normalizedDB = parsedDB.map((ex: Exercise) => ({
            ...ex,
            element: normalizeElement(ex.element)
        }));
        setExercises(normalizedDB);
      } catch (e) {
        console.error("Failed to parse DB", e);
      }
    } else {
        // First load
        setExercises(INITIAL_EXERCISES);
    }

    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }

    if (savedHistory) {
      try {
        setLessonHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }

    if (savedFavorites) {
      try {
        setFavoriteIds(JSON.parse(savedFavorites));
      } catch (e) {
        console.error("Failed to parse favorites", e);
      }
    }
    
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(exercises));
    }
  }, [exercises, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    }
  }, [settings, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(lessonHistory));
    }
  }, [lessonHistory, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favoriteIds));
    }
  }, [favoriteIds, isLoaded]);

  const addExercise = (exercise: Omit<Exercise, 'id'>) => {
    const newExercise = { ...exercise, id: crypto.randomUUID() };
    setExercises(prev => [...prev, newExercise]);
  };

  const updateExercise = (id: string, updates: Partial<Exercise>) => {
    setExercises(prev => prev.map(ex => ex.id === id ? { ...ex, ...updates } : ex));
  };

  const deleteExercise = (id: string) => {
    setExercises(prev => prev.filter(ex => ex.id !== id));
  };

  // When resetting, use the NEW full list
  const resetDB = () => {
    setExercises(INITIAL_EXERCISES);
    // Also clear the local storage explicitly to ensure it sticks
    localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(INITIAL_EXERCISES));
  };

  const importExercises = (data: Exercise[]) => {
    // Normalize imported data
    const normalizedData = data.map(ex => ({
        ...ex,
        element: normalizeElement(ex.element)
    }));
    setExercises(normalizedData);
  };

  const addLessonRecord = (record: LessonRecord) => {
    setLessonHistory(prev => [record, ...prev]);
  };

  const updateLessonRecord = (id: string, updates: Partial<LessonRecord>) => {
    setLessonHistory(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const deleteLessonRecord = (id: string) => {
    setLessonHistory(prev => prev.filter(r => r.id !== id));
  };

  const importHistory = (data: LessonRecord[]) => {
    setLessonHistory(prev => {
      const existingIds = new Set(prev.map(p => p.id));
      const newRecords = data.filter(d => !existingIds.has(d.id));
      return [...newRecords, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });
  };

  const toggleFavorite = (id: string) => {
    setFavoriteIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(fid => fid !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const isFavorite = (id: string) => favoriteIds.includes(id);

  return (
    <AppContext.Provider value={{
      exercises,
      settings,
      lessonHistory,
      favoriteIds,
      setSettings,
      addExercise,
      updateExercise,
      deleteExercise,
      resetDB,
      importExercises,
      addLessonRecord,
      updateLessonRecord,
      deleteLessonRecord,
      importHistory,
      toggleFavorite,
      isFavorite
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
