import { Exercise, GeneratedMenuItem, GenerationSettings, INITIAL_EXERCISES } from "./types";

// Fixed Items Definitions
const PREP_TIME_SEC = 3 * 60; // 3 minutes
const STRETCH_TIME_SEC = 5 * 60; // 5 minutes

// Total Time Calculation (Example: 30 mins total lesson?)
// User didn't specify total lesson time, but previously it was 25 mins.
// Now we have Prep(3) + Stretch(5) = 8 mins fixed.
// Plus Warmup(1-2) + Main(N) + Cooldown(1-2).
// Let's assume the previous logic of "Active Time" applies to the Main part? 
// Or Warmup+Main+Cooldown share the "Active Time"?
// The user prompt implies a structure change.
// Let's assume a standard 30-45 min lesson context, or just calculate times based on slots.
// Previously: Total 25, Cooldown 5, Active 20.
// Let's set a default standard or calculate dynamically.
// For now, let's keep the individual item durations reasonable (e.g. 2-3 mins).
// Or stick to a total target. Let's assume TOTAL 30 mins for now if not specified.
// Prep(3) + Stretch(5) = 8. Remaining 22 mins for Warmup/Main/Cool.

const TARGET_TOTAL_MIN = 30;
const ACTIVE_TIME_SEC = (TARGET_TOTAL_MIN - 3 - 5) * 60; // 22 minutes for exercises

export const PREP_ITEM: GeneratedMenuItem = {
  time: "3:00",
  durationSec: PREP_TIME_SEC,
  exercise: {
    id: "prep",
    element: "準備運動",
    category: "導入",
    name: "挨拶・体調確認・軽くほぐす",
    points: "体調チェック",
    intensity: 1,
    description: "参加者の体調を確認し、軽く関節をほぐします。"
  }
};

export const STRETCH_ITEM: GeneratedMenuItem = {
  time: "5:00",
  durationSec: STRETCH_TIME_SEC,
  exercise: {
    id: "stretch",
    element: "ストレッチ",
    category: "整理体操",
    name: "整理体操（自由）",
    points: "呼吸を整える",
    intensity: 1,
    description: "使った筋肉を中心に、ゆっくりとストレッチを行います。"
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
  
  // Helper for shuffling
  const shuffle = <T>(array: T[]) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  // --- 1. PREPARE POOLS ---
  
  // 0. Filter by Lesson Type first
  // If '通常' (Standard), exclude exercises marked as 'ミット', 'ヌードル', 'ダンベル', '定位置'.
  // But wait, '通常' should mostly be Walking/Aerobics/Bodyweight.
  // If 'ミット', include exercises marked as 'ミット' AND general ones? Or ONLY Mitts?
  // User says: "If Mitts selected, generate candidates ONLY from Mitt materials". 
  // "If Standard, generate candidates ONLY from Standard materials".
  
  // Note: Most old exercises don't have lessonType field.
  // We need to infer '通常' if lessonType is undefined.
  
  const currentLessonType = settings.lessonType || '通常';
  
  const typeFilteredExercises = exercises.filter(ex => {
      // If exercise has a specific lessonType, it MUST match the setting.
      if (ex.lessonType && ex.lessonType !== currentLessonType) {
          return false;
      }
      
      // If exercise has NO lessonType (undefined):
      // - It is considered '通常' (Standard).
      // - So if setting is '通常', include it.
      // - If setting is 'ミット', exclude it (User: "Use ONLY Mitt materials").
      if (!ex.lessonType) {
          return currentLessonType === '通常';
      }
      
      return true; // Match
  });
  
  // Warm-up Pool: Basic Movement ("基本移動")
  // Note: Even in Mitt class, do we do Basic Movement warmup?
  // Usually yes, but user said "Only from Mitt materials".
  // Let's assume WarmUp (Basic Movement) is UNIVERSAL if available in the filtered set.
  // BUT if we filtered strictly above, "基本移動" exercises (which are usually '通常') might be gone if mode is 'ミット'.
  // If the user wants strictly ONLY Mitt exercises, then WarmUp might also need to be Mitt-based or skipped.
  // Let's check if '基本移動' exists in the filtered set.
  
  const warmUpElement = "基本移動";
  const warmUpCandidates = typeFilteredExercises.filter(ex => ex.element === warmUpElement);

  // Cool-down Pool: Cool-down ("クールダウン")
  const coolDownElement = "クールダウン";
  // Same logic for CoolDown
  const strictCoolDownCandidates = typeFilteredExercises.filter(ex => ex.element === coolDownElement);

  // Main Pool: EVERYTHING ELSE
  // Exclude Basic Movement and Cool-down
  const mainCandidates = typeFilteredExercises.filter(ex => 
      ex.element !== warmUpElement && 
      ex.element !== coolDownElement &&
      settings.selectedElements.includes(ex.element) && // Only user-selected elements
      ex.intensity <= settings.maxIntensity &&
      ex.intensity >= 1
  );


  // --- 2. SELECT WARM-UP (1-2 items) ---
  let warmUpSelection: Exercise[] = [];
  if (warmUpCandidates.length > 0) {
      // Pick 1-2 random
      const count = Math.min(warmUpCandidates.length, 2); // Default to 2 if available
      warmUpSelection = shuffle(warmUpCandidates).slice(0, count);
  } else {
      // Warning? For now just empty.
  }

  // --- 3. SELECT COOL-DOWN (1-2 items) ---
  let coolDownSelection: Exercise[] = [];
  if (strictCoolDownCandidates.length > 0) {
      const count = Math.min(strictCoolDownCandidates.length, 2); // Default to 2
      coolDownSelection = shuffle(strictCoolDownCandidates).slice(0, count);
  } else {
      // Fallback or empty
  }

  // --- 4. SELECT MAIN (settings.totalCount items) ---
  // We use the existing logic (Random/Balance/Template) for the MAIN PART ONLY.
  // The 'settings.totalCount' applies to this part.
  
  let mainSelection: Exercise[] = [];
  const mainTotalCount = settings.totalCount;

  if (mainCandidates.length < mainTotalCount) {
      return { 
        success: false, 
        items: [], 
        error: `メインパートの候補が足りません。条件に合う種目は ${mainCandidates.length} 件ですが、${mainTotalCount} 件必要です。` 
      };
  }

  // Use a modified settings object for the main logic
  const mainSettings = {
      ...settings,
      totalCount: mainTotalCount,
      // Remove excluded elements from selectedElements to avoid confusion in logic
      selectedElements: settings.selectedElements.filter(e => e !== warmUpElement && e !== coolDownElement)
  };

  const shuffledMainCandidates = shuffle(mainCandidates);
  let error: string | undefined;

  if (settings.mode === 'random') {
      mainSelection = shuffledMainCandidates.slice(0, mainTotalCount);
  } else if (settings.mode === 'balance') {
      const balanceSelection: Exercise[] = [];
      const usedIds = new Set<string>();

      for (const [element, minCount] of Object.entries(settings.balanceRequirements)) {
          if (!mainSettings.selectedElements.includes(element) || minCount <= 0) continue;
          
          const elementCandidates = shuffledMainCandidates.filter(ex => ex.element === element);
          if (elementCandidates.length < minCount) {
               return { success: false, items: [], error: `要素「${element}」の候補不足です。` };
          }
          for(let i=0; i<minCount; i++) {
              balanceSelection.push(elementCandidates[i]);
              usedIds.add(elementCandidates[i].id);
          }
      }
      
      const remaining = mainTotalCount - balanceSelection.length;
      if (remaining < 0) return { success: false, items: [], error: "最低数の合計が設定数を超えています" };
      
      const available = shuffledMainCandidates.filter(ex => !usedIds.has(ex.id));
      if (available.length < remaining) return { success: false, items: [], error: "残り枠の候補が不足しています" };
      
      mainSelection = shuffle([...balanceSelection, ...available.slice(0, remaining)]);

  } else if (settings.mode === 'template') {
      // Simple template logic
       const templateSelection: Exercise[] = [];
       const usedIds = new Set<string>();
       
       for(const step of settings.templateSteps) {
           // Skip if step asks for excluded elements (Warmup/Cooldown)
           if (step.element === warmUpElement || step.element === coolDownElement) continue;

           const candidate = shuffledMainCandidates.find(ex => ex.element === step.element && !usedIds.has(ex.id));
           if (candidate) {
               templateSelection.push(candidate);
               usedIds.add(candidate.id);
           }
           if (templateSelection.length >= mainTotalCount) break;
       }
       
       const remaining = mainTotalCount - templateSelection.length;
       if (remaining > 0) {
           const available = shuffledMainCandidates.filter(ex => !usedIds.has(ex.id));
           mainSelection = [...templateSelection, ...available.slice(0, remaining)];
       } else {
           mainSelection = templateSelection.slice(0, mainTotalCount);
       }
  }

  // --- 5. SORT MAIN SELECTION (Configuration Mode) ---
  if (settings.configurationMode === 'mountain') {
      const mountainPriority: Record<string, number> = {
          "基本移動": 0, // Should stay separate but for sorting logic
          "関節可動域": 10,
          "上半身（筋刺激）": 20, 
          "下半身（筋刺激）": 21,
          
          "体幹": 30,

          // Peak Area
          "有酸素": 40,
          "コンビネーション": 41,
          
          "バランス": 50,
          "ヌードル": 51, // If any
          "脳トレ": 60,
          
          "クールダウン": 90,
          "整理体操": 99
      };
      mainSelection.sort((a, b) => (mountainPriority[a.element] ?? 45) - (mountainPriority[b.element] ?? 45));
  } else {
      // Standard (王道) - Default
      const standardPriority: Record<string, number> = {
          "基本移動": 0,
          "関節可動域": 10,
          
          "上半身（筋刺激）": 20, 
          "下半身（筋刺激）": 21,
          
          "体幹": 30,
          
          "コンビネーション": 40,
          "有酸素": 41, // Slightly later than mountain
          
          "バランス": 50,
          "ヌードル": 51, // If any
          
          "脳トレ": 60,
          
          "クールダウン": 90,
          "整理体操": 99
      };
      mainSelection.sort((a, b) => (standardPriority[a.element] ?? 65) - (standardPriority[b.element] ?? 65));
  }


  // --- 6. ASSEMBLE & CALCULATE TIMES ---
  // Structure: Prep -> WarmUp -> Main -> CoolDown -> Stretch
  const finalSequence: GeneratedMenuItem[] = [];
  
  // 1) Prep
  finalSequence.push(PREP_ITEM);

  // Calculate durations for generated items
  // Total Active Time is shared? Or fixed per item?
  // Let's assume a rough standard duration per item to fit the target time.
  // Or distribute ACTIVE_TIME_SEC across (WarmUp + Main + CoolDown) count.
  const totalGeneratedCount = warmUpSelection.length + mainSelection.length + coolDownSelection.length;
  const baseDuration = Math.floor(ACTIVE_TIME_SEC / Math.max(1, totalGeneratedCount));
  const remainder = ACTIVE_TIME_SEC % Math.max(1, totalGeneratedCount);

  let currentIndex = 0;
  
  const createItem = (ex: Exercise): GeneratedMenuItem => {
      const extra = currentIndex < remainder ? 1 : 0;
      const dur = baseDuration + extra;
      currentIndex++;
      return {
          time: formatTime(dur),
          exercise: ex,
          durationSec: dur
      };
  };

  // 2) WarmUp
  warmUpSelection.forEach(ex => finalSequence.push(createItem(ex)));
  
  // 3) Main
  mainSelection.forEach(ex => finalSequence.push(createItem(ex)));
  
  // 4) CoolDown
  coolDownSelection.forEach(ex => finalSequence.push(createItem(ex)));
  
  // 5) Stretch
  finalSequence.push(STRETCH_ITEM);


  return { success: true, items: finalSequence };
}
