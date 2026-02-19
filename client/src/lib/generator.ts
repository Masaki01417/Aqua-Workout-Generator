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
  
  // Helper for shuffling
  const shuffle = <T>(array: T[]) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  // 1. Filter candidates based on settings (General Filter)
  let allCandidates = exercises.filter(ex => 
    settings.selectedElements.includes(ex.element) &&
    ex.intensity <= settings.maxIntensity &&
    ex.intensity >= 1
  );

  // --- INTRO LOGIC (Fixed 2 Basic Movements) ---
  const introElement = "基本移動";
  const introMaxCount = 2;
  let introItems: Exercise[] = [];

  // Determine if we need to pick intro items
  if (settings.selectedElements.includes(introElement)) {
      const introCandidates = allCandidates.filter(ex => ex.element === introElement);
      
      // Shuffle and pick up to 2
      introItems = shuffle(introCandidates).slice(0, introMaxCount);
      
      // Note: If introCandidates.length < 2, we just take what we have (0 or 1).
      // User Requirement: "Even if insufficient, fill the rest with normal generation"
  }

  // --- PREPARE FOR REMAINING SLOTS ---
  // The rest of the menu MUST NOT contain "基本移動"
  // So we exclude "基本移動" from candidates and from the settings used for calculation
  const remainingCandidates = allCandidates.filter(ex => ex.element !== introElement);
  
  // Calculate how many more we need
  const totalNeeded = settings.totalCount;
  const currentCount = introItems.length;
  const remainingNeeded = totalNeeded - currentCount;

  if (remainingNeeded <= 0) {
      // If intro filled everything (unlikely unless totalCount is very small), just return
      const finalSelection = introItems.slice(0, totalNeeded);
       return buildResult(finalSelection, settings);
  }

  // Create a modified settings object for the strategy to use
  // We remove '基本移動' from selectedElements so strategies don't try to pick it
  const remainingSettings = {
      ...settings,
      totalCount: remainingNeeded,
      selectedElements: settings.selectedElements.filter(e => e !== introElement)
  };

  // Prepare the pool for strategies (already filtered by element/intensity)
  // We shuffle them for random selection
  let pool = shuffle(remainingCandidates);
  let mainSelection: Exercise[] = [];
  let error: string | undefined;

  // --- STRATEGY EXECUTION ---

  if (settings.mode === 'random') {
      // Just pick top N from shuffled pool
      if (pool.length < remainingNeeded) {
          return { success: false, items: [], error: `残り枠(${remainingNeeded}枠)を埋める候補が足りません。(候補: ${pool.length})` };
      }
      mainSelection = pool.slice(0, remainingNeeded);

  } else if (settings.mode === 'balance') {
      const balanceSelection: Exercise[] = [];
      const usedIds = new Set<string>();

      // Satisfy minimums for NON-Intro elements
      for (const [element, minCount] of Object.entries(settings.balanceRequirements)) {
          // Skip if element is excluded (Intro) or not selected
          if (!remainingSettings.selectedElements.includes(element) || minCount <= 0) continue;

          const elementCandidates = pool.filter(ex => ex.element === element);
          
          if (elementCandidates.length < minCount) {
             return { success: false, items: [], error: `要素「${element}」の候補不足です。必要数: ${minCount}, 候補数: ${elementCandidates.length}` };
          }
          
          for(let i=0; i<minCount; i++) {
            balanceSelection.push(elementCandidates[i]);
            usedIds.add(elementCandidates[i].id);
          }
      }

      // Fill the rest of the 'remaining' slots
      const filledSoFar = balanceSelection.length;
      const slotsLeft = remainingNeeded - filledSoFar;

      if (slotsLeft < 0) {
           return { success: false, items: [], error: `最低数の合計(${filledSoFar})が残り枠(${remainingNeeded})を超えています。` };
      }

      const availableForFill = pool.filter(ex => !usedIds.has(ex.id));
      
      if (availableForFill.length < slotsLeft) {
          return { success: false, items: [], error: `残り枠を埋める候補が足りません。` };
      }

      // Combine balance picks + random fill
      const randomFill = availableForFill.slice(0, slotsLeft);
      // Shuffle the main part so types are mixed
      mainSelection = shuffle([...balanceSelection, ...randomFill]);

  } else if (settings.mode === 'template') {
      const templateSelection: Exercise[] = [];
      const usedIds = new Set<string>();
      
      // Filter template steps to exclude "基本移動" if strictly enforced?
      // User says: "Template all same behavior" -> Intro is fixed at start. 
      // What if template asks for "基本移動"?
      // Rule 4 says: "In normal generation (remaining slots), exclude Basic Movement from candidates".
      // This implies we should SKIP "Basic Movement" steps in the template for the remaining slots?
      // OR, we assume the template steps provided by the user (or default) might need adjustment.
      // If the template explicitly asks for "基本移動", and we already put 2 at the start...
      // If we strictly follow "Basic Movement is ONLY 2 at start", then we should SKIP any template step that asks for "基本移動".
      
      const filteredTemplateSteps = settings.templateSteps.filter(step => step.element !== introElement);
      
      // We process the filtered steps
      // Note: If template had 12 steps and we removed 2 "Walking" steps, we have 10 steps.
      // We have remainingNeeded slots (e.g. 10).
      // Ideally they match. If not, we fill or cut.
      
      for (const step of filteredTemplateSteps) {
          if (!remainingSettings.selectedElements.includes(step.element)) {
              // Skip or Error?
              // "Included in Selected Elements" check
              // If not selected, we can't pick it.
               return { success: false, items: [], error: `テンプレ要素「${step.element}」は「使用する要素」に含まれていません。` };
          }
          
          const candidate = pool.find(ex => ex.element === step.element && !usedIds.has(ex.id));
          if (!candidate) {
               return { success: false, items: [], error: `テンプレ要素「${step.element}」の候補が見つからないか、使い切りました。` };
          }
          templateSelection.push(candidate);
          usedIds.add(candidate.id);
          
          // Stop if we filled remainingNeeded (though template usually matches total)
          if (templateSelection.length >= remainingNeeded) break;
      }
      
      // Fill remaining if needed
      const currentTemplateCount = templateSelection.length;
      const finalSlotsNeeded = remainingNeeded - currentTemplateCount;
      
      if (finalSlotsNeeded > 0) {
          const availableForFill = pool.filter(ex => !usedIds.has(ex.id));
           if (availableForFill.length < finalSlotsNeeded) {
              return { success: false, items: [], error: `テンプレ後の残り枠を埋める候補が足りません。` };
          }
          mainSelection = [...templateSelection, ...availableForFill.slice(0, finalSlotsNeeded)];
      } else {
          mainSelection = templateSelection.slice(0, remainingNeeded);
      }
  }

  // --- FINALIZE ---
  let finalExercises = [...introItems, ...mainSelection];

  // --- CONFIGURATION SORTING ---
  // Apply sorting based on configuration mode
  // Important: Intro items (Basic Movement) must stay at the top.
  // The 'introItems' array contains them. 'mainSelection' contains the rest.
  // We sort 'mainSelection' according to the rules, then append to 'introItems'.
  
  if (settings.configurationMode === 'mountain') {
      // Mountain Order:
      // 1) Basic Movement (Intro) - handled by introItems
      // 2) Muscle (Upper/Lower/Resistance/Mitt/Dumbbell/Noodle?) -> Let's group Muscle types
      // 3) Aerobic (Peak) - Aerobic/Resistance(Speed)
      // 4) Core
      // 5) Balance / Brain / Combination
      // 6) Breathing / Fingers / Etc.
      
      // Define priority map (Lower number = Earlier)
      const mountainPriority: Record<string, number> = {
          "基本移動": 0, // Should not be in mainSelection, but just in case
          "上半身（筋刺激）": 10,
          "下半身（筋刺激）": 11,
          "水中ダンベル": 12,
          "ミット": 13,
          "定位置トレーニング": 14, // Assuming Muscle/Core mix, put early
          
          "有酸素": 20, // Peak
          "抵抗操作": 21, // Often high intensity
          
          "体幹": 30,
          
          "バランス": 40,
          "ヌードル": 41,
          "脳トレ": 42,
          "コンビネーション": 43,
          "指・神経刺激": 44,
          
          "呼吸系": 50,
          "整理体操": 99
      };
      
      mainSelection.sort((a, b) => {
          const pA = mountainPriority[a.element] ?? 45; // Default to 'Others' before breathing
          const pB = mountainPriority[b.element] ?? 45;
          return pA - pB;
      });
      
  } else {
      // Standard (王道) Order (Default):
      // 1) Basic Movement (Intro)
      // 2) Upper Body
      // 3) Lower Body
      // 4) Core
      // 5) Aerobic
      // 6) Balance
      // 7) Brain
      // 8) Breathing
      
      const standardPriority: Record<string, number> = {
          "基本移動": 0,
          "上半身（筋刺激）": 10,
          "水中ダンベル": 11,
          "ミット": 12,
          
          "下半身（筋刺激）": 20,
          
          "体幹": 30,
          "定位置トレーニング": 31,
          
          "有酸素": 40,
          "抵抗操作": 41,
          
          "バランス": 50,
          "ヌードル": 51,
          
          "脳トレ": 60,
          "コンビネーション": 61,
          "指・神経刺激": 62,
          
          "呼吸系": 70,
          "整理体操": 99
      };

      mainSelection.sort((a, b) => {
          const pA = standardPriority[a.element] ?? 65; // Default to 'Others' before breathing
          const pB = standardPriority[b.element] ?? 65;
          return pA - pB;
      });
  }

  // Re-combine
  finalExercises = [...introItems, ...mainSelection];

  return buildResult(finalExercises, settings);
}

function buildResult(selectedExercises: Exercise[], settings: GenerationSettings): { success: boolean; items: GeneratedMenuItem[]; error?: string } {
  // Calculate durations
  const baseDuration = Math.floor(ACTIVE_TIME_SEC / settings.totalCount);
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
