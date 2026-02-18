import React, { createContext, useContext, useState, useEffect } from 'react';
import { Exercise, INITIAL_EXERCISES, GenerationSettings, DEFAULT_ELEMENTS, DEFAULT_SETTINGS } from './types';

const STORAGE_KEY_DB = 'aquawalk-db-v1';
const STORAGE_KEY_SETTINGS = 'aquawalk-settings-v1';

interface AppContextType {
  exercises: Exercise[];
  settings: GenerationSettings;
  setSettings: (s: GenerationSettings) => void;
  addExercise: (e: Omit<Exercise, 'id'>) => void;
  updateExercise: (id: string, e: Partial<Exercise>) => void;
  deleteExercise: (id: string) => void;
  resetDB: () => void;
  importExercises: (data: Exercise[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [exercises, setExercises] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedDB = localStorage.getItem(STORAGE_KEY_DB);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);

    if (savedDB) {
      try {
        setExercises(JSON.parse(savedDB));
      } catch (e) {
        console.error("Failed to parse DB", e);
      }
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

  const resetDB = () => {
    setExercises(INITIAL_EXERCISES);
  };

  const importExercises = (data: Exercise[]) => {
    // Basic validation could go here
    setExercises(data);
  };

  return (
    <AppContext.Provider value={{
      exercises,
      settings,
      setSettings,
      addExercise,
      updateExercise,
      deleteExercise,
      resetDB,
      importExercises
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
