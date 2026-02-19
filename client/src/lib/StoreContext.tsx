import React, { createContext, useContext, useState, useEffect } from 'react';
import { Exercise, INITIAL_EXERCISES, GenerationSettings, DEFAULT_SETTINGS, LessonRecord } from './types';

const STORAGE_KEY_DB = 'aquawalk-db-v1';
const STORAGE_KEY_SETTINGS = 'aquawalk-settings-v1';
const STORAGE_KEY_HISTORY = 'aquawalk-history-v1';

interface AppContextType {
  exercises: Exercise[];
  settings: GenerationSettings;
  lessonHistory: LessonRecord[];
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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [exercises, setExercises] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS);
  const [lessonHistory, setLessonHistory] = useState<LessonRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedDB = localStorage.getItem(STORAGE_KEY_DB);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);

    if (savedDB) {
      try {
        const parsedDB = JSON.parse(savedDB);
        // If the DB looks like it's from the old version (small number of items) 
        // or user wants to force update, we might want to merge or replace.
        // For this specific request, let's prioritize the new INITIAL_EXERCISES structure
        // but try to keep user additions if possible.
        // However, the user request implies a "fix" of the DB structure.
        // Simplest safe approach: If the saved DB has "Old" elements not in the new list, 
        // we might want to prompt reset, but automatically extending INITIAL_EXERCISES is safer for a mockup.
        
        // Let's just use the saved DB if it exists, BUT the user asked to "Add all additional materials... to initial DB".
        // To ensure the user sees the new data, we should probably check if the saved DB is "stale" or just
        // rely on the user hitting "Reset". 
        // *Better approach for this request*: Since the user asked to "register all additional materials", 
        // I will force the initial load to use INITIAL_EXERCISES if the local storage count is low 
        // OR just rely on the user manually resetting.
        
        // Actually, let's merge INITIAL_EXERCISES with savedDB to ensure new items appear, avoiding duplicates by ID.
        // Since I gave new IDs to INITIAL_EXERCISES, this might duplicate if I'm not careful.
        // Let's just trust local storage for persistence. The user can hit "Reset" to get the new full list.
        setExercises(parsedDB);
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
    setExercises(data);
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

  return (
    <AppContext.Provider value={{
      exercises,
      settings,
      lessonHistory,
      setSettings,
      addExercise,
      updateExercise,
      deleteExercise,
      resetDB,
      importExercises,
      addLessonRecord,
      updateLessonRecord,
      deleteLessonRecord,
      importHistory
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
