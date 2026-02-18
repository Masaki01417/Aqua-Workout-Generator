import { useState, useEffect } from 'react';
import { Exercise, INITIAL_EXERCISES, GenerationSettings, DEFAULT_ELEMENTS } from './types';

const STORAGE_KEY_DB = 'aquawalk-db-v1';
const STORAGE_KEY_SETTINGS = 'aquawalk-settings-v1';

const DEFAULT_SETTINGS: GenerationSettings = {
  maxIntensity: 5,
  totalCount: 12,
  mode: 'random',
  selectedElements: [...DEFAULT_ELEMENTS],
  balanceRequirements: Object.fromEntries(DEFAULT_ELEMENTS.map(e => [e, 0])),
  templateSteps: []
};

export function useAppStore() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedDB = localStorage.getItem(STORAGE_KEY_DB);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);

    if (savedDB) {
      try {
        setExercises(JSON.parse(savedDB));
      } catch (e) {
        console.error("Failed to parse DB", e);
        setExercises(INITIAL_EXERCISES);
      }
    } else {
      setExercises(INITIAL_EXERCISES);
    }

    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error("Failed to parse settings", e);
        setSettings(DEFAULT_SETTINGS);
      }
    } else {
      setSettings(DEFAULT_SETTINGS);
    }
    
    setIsLoaded(true);
  }, []);

  // Save to local storage whenever changes happen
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

  return {
    exercises,
    settings,
    setSettings,
    addExercise,
    updateExercise,
    deleteExercise,
    resetDB,
    isLoaded
  };
}
