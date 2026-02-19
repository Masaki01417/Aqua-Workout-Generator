import { Exercise, GeneratedMenuItem, GenerationSettings, INITIAL_EXERCISES } from "./types";

const TOTAL_TIME_SEC = 25 * 60; // 25 minutes
const COOLDOWN_TIME_SEC = 5 * 60; // 5 minutes
const ACTIVE_TIME_SEC = TOTAL_TIME_SEC - COOLDOWN_TIME_SEC; // 20 minutes

export const COOLDOWN_ITEM: GeneratedMenuItem = {
  time: "5:00",
  durationSec: COOLDOWN_TIME_SEC,
  exercise: {
    id: "cooldown",
    element: "クールダウン",
    category: "整理体操",
    name: "ストレッチ／整理体操（自由）",
    points: "呼吸を整え、関節をゆっくり動かす",
    intensity: 1,
    description: "肩・股関節・体側・ふくらはぎ等を中心に実施"
  }
};

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function generateMenu(
  exercises: Exercise[],
  settings: GenerationSettings
): { success: boolean; items: GeneratedMenuItem[]; error?: string } {
  
  // 1. Filter candidates
  // Ensure we STRICTLY filter by selected elements first
  const candidates = exercises.filter(ex => 
    settings.selectedElements.includes(ex.element) &&
    ex.intensity <= settings.maxIntensity &&
    ex.intensity >= 1
  );

  if (candidates.length < settings.totalCount) {
    return { 
      success: false, 
      items: [], 
      error: `候補が足りません。条件に合う種目は ${candidates.length} 件ですが、${settings.totalCount} 件必要です。` 
    };
  }

  let selectedExercises: Exercise[] = [];

  // Shuffle candidates helper
  const shuffle = <T>(array: T[]) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  const shuffledCandidates = shuffle(candidates);

  if (settings.mode === 'random') {
    // 2025-02-19: Rule update - "基本移動" should be prioritized as introduction (2 items) if available/selected
    // If "基本移動" is selected, we try to pick 2 unique ones and put them at the start.
    
    let introItems: Exercise[] = [];
    const introElement = "基本移動";
    const introCount = 2;

    if (settings.selectedElements.includes(introElement)) {
        // Find candidates for intro
        const introCandidates = candidates.filter(ex => ex.element === introElement);
        // Shuffle and pick 2
        const pickedIntro = shuffle(introCandidates).slice(0, introCount);
        introItems = pickedIntro;
        
        // Mark as used? 
        // If we want them EXCLUSIVE (not appearing again), add to usedIds?
        // Usually yes.
        // Wait, "random" logic below shuffles everything. We need to handle this carefully.
        // Strategy: 
        // 1. Pick intro items.
        // 2. Remove them from pool (or just pick others from remaining).
        // 3. Fill the rest of (totalCount - introCount) from remaining candidates.
        // 4. Combine: [Intro, ...Rest]
        
        // However, if introCandidates < 2, we just take what we have.
    }
    
    // Remaining count needed
    const remainingCount = settings.totalCount - introItems.length;
    
    // Filter out used intro items from candidates to avoid duplicates (unless we allow duplicates? "Unique" is usually preferred)
    const introIds = new Set(introItems.map(i => i.id));
    const remainingCandidates = shuffledCandidates.filter(ex => !introIds.has(ex.id));
    
    // Pick rest
    const restItems = remainingCandidates.slice(0, remainingCount);
    
    // Combine (Intro first, then Rest shuffled? Or rest is already shuffled)
    // Intro items should be at the START.
    selectedExercises = [...introItems, ...restItems];
    
    // Note: If we don't shuffle selectedExercises again, intro stays at top.
    // BUT the original code did: selectedExercises = shuffledCandidates.slice(0, settings.totalCount);
    // And later: if (mode !== 'template') selectedExercises.sort(...)
    // We need to prevent the final sort from mixing intro items if we want them fixed at start.
    // See "FINALIZE" section below.

  } 
  else if (settings.mode === 'balance') {
    const balanceSelection: Exercise[] = [];
    const usedIds = new Set<string>();

    // First pass: satisfy minimums
    // Only iterate through elements that are actually SELECTED
    for (const [element, minCount] of Object.entries(settings.balanceRequirements)) {
      // Logic fix: Only respect minimums if the element is in the selected list
      if (settings.selectedElements.includes(element) && minCount > 0) {
        const elementCandidates = shuffledCandidates.filter(ex => ex.element === element);
        if (elementCandidates.length < minCount) {
          return { success: false, items: [], error: `要素「${element}」の候補不足です。必要数: ${minCount}, 候補数: ${elementCandidates.length}` };
        }
        
        for(let i=0; i<minCount; i++) {
          balanceSelection.push(elementCandidates[i]);
          usedIds.add(elementCandidates[i].id);
        }
      }
    }

    // Fill remaining spots
    const remainingNeeded = settings.totalCount - balanceSelection.length;
    if (remainingNeeded < 0) {
       return { success: false, items: [], error: `最低数の合計(${balanceSelection.length})が総種目数(${settings.totalCount})を超えています。` };
    }

    // Remaining candidates are already filtered by selectedElements at the very top (candidates variable)
    const remainingCandidates = shuffledCandidates.filter(ex => !usedIds.has(ex.id));
    
    if (remainingCandidates.length < remainingNeeded) {
       return { success: false, items: [], error: `残り枠を埋める候補が足りません。` };
    }

    // Combine
    // If "基本移動" should be prioritized as Intro in Balance mode too:
    const introElement = "基本移動";
    const others = [...remainingCandidates.slice(0, remainingNeeded)];
    let combined = [...balanceSelection, ...others];
    
    // Sort logic: Put "基本移動" first, then others shuffled?
    // balanceSelection already has some order (by element iteration).
    // others are random.
    
    if (settings.selectedElements.includes(introElement)) {
        const intros = combined.filter(ex => ex.element === introElement);
        const nonIntros = combined.filter(ex => ex.element !== introElement);
        // Shuffle non-intros
        nonIntros.sort(() => 0.5 - Math.random());
        // Combine
        selectedExercises = [...intros, ...nonIntros];
    } else {
        selectedExercises = shuffle(combined);
    }
  }
  else if (settings.mode === 'template') {
    const templateSelection: Exercise[] = [];
    const usedIds = new Set<string>();

    // First pass: Fill template slots
    for (const step of settings.templateSteps) {
      // Find a candidate for this element that hasn't been used
      // Note: If template step element is NOT in selectedElements, we might have an issue
      // Logic decision: Template overrides selected elements? Or respects them?
      // User requirement: "Generated exercises ONLY come from Selected Elements"
      // So if template asks for "Walking" but "Walking" is unchecked, it should fail or skip?
      // "Balance" mode was specifically mentioned. Let's assume Template should respect selection too or warn.
      // But standard template behavior usually implies specific intent. 
      // Let's enforce the check:
      if (!settings.selectedElements.includes(step.element)) {
         return { success: false, items: [], error: `テンプレ要素「${step.element}」は「使用する要素」に含まれていません。` };
      }

      const candidate = shuffledCandidates.find(ex => ex.element === step.element && !usedIds.has(ex.id));
      
      if (!candidate) {
         return { success: false, items: [], error: `テンプレ要素「${step.element}」の候補が見つからないか、使い切りました。` };
      }
      
      templateSelection.push(candidate);
      usedIds.add(candidate.id);
    }

    // Fill remaining if template steps < total count
    const remainingNeeded = settings.totalCount - templateSelection.length;
     if (remainingNeeded < 0) {
       // If template has more steps than total count, we just truncate (or should we error? sticking to "fill rest")
       selectedExercises = templateSelection.slice(0, settings.totalCount);
    } else {
       const remainingCandidates = shuffledCandidates.filter(ex => !usedIds.has(ex.id));
       if (remainingCandidates.length < remainingNeeded) {
          return { success: false, items: [], error: `テンプレ後の残り枠を埋める候補が足りません。` };
       }
       selectedExercises = [...templateSelection, ...remainingCandidates.slice(0, remainingNeeded)];
    }
  }

  // Calculate durations
  const baseDuration = Math.floor(ACTIVE_TIME_SEC / settings.totalCount);
  // Distribute remainder seconds to first few exercises to exactly match 20 mins
  const remainder = ACTIVE_TIME_SEC % settings.totalCount;

  const resultItems: GeneratedMenuItem[] = selectedExercises.map((ex, index) => {
    const extra = index < remainder ? 1 : 0;
    const duration = baseDuration + extra;
    return {
      time: formatTime(duration),
      exercise: ex,
      durationSec: duration
    };
  });

  // Append Cooldown
  resultItems.push(COOLDOWN_ITEM);

  return { success: true, items: resultItems };
}
