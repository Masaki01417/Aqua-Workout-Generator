export type ExerciseElement = string;
export type ExerciseCategory = string;
export type ExerciseIntensity = number; // 1-5

export interface Exercise {
  id: string;
  element: ExerciseElement;
  category: ExerciseCategory;
  name: string;
  points: string;
  intensity: ExerciseIntensity;
  description: string;
}

export type GenerationMode = 'random' | 'balance' | 'template';

export interface ElementRequirement {
  element: ExerciseElement;
  minCount: number;
}

export interface TemplateStep {
  id: string;
  element: ExerciseElement;
  duration?: string; // Optional override
}

export interface GenerationSettings {
  maxIntensity: ExerciseIntensity;
  totalCount: number;
  mode: GenerationMode;
  selectedElements: ExerciseElement[];
  balanceRequirements: Record<string, number>; // Element -> minCount
  templateSteps: TemplateStep[];
}

export interface GeneratedMenuItem {
  time: string; // mm:ss
  exercise: Exercise;
  durationSec: number;
}

export const DEFAULT_ELEMENTS = [
  "ウォーキング",
  "アッパーボディ",
  "ロワーボディ",
  "コーディネーション",
  "筋コンディショニング"
];

export const INITIAL_EXERCISES: Exercise[] = [
  { id: '1', element: 'ウォーキング', category: '基本', name: '前歩き', points: '背筋を伸ばす', intensity: 1, description: '基本の姿勢で前へ歩きます' },
  { id: '2', element: 'ウォーキング', category: '変化', name: '大股歩き', points: '踵から着地', intensity: 2, description: '普段より歩幅を大きくして歩きます' },
  { id: '3', element: 'ウォーキング', category: '変化', name: 'ニーアップウォーク', points: '膝を高く', intensity: 3, description: '膝をおへその高さまで上げて歩きます' },
  { id: '4', element: 'アッパーボディ', category: '腕', name: 'ブレストアーム', points: '水をかく', intensity: 2, description: '平泳ぎの手の動きで進みます' },
  { id: '5', element: 'アッパーボディ', category: '肩', name: 'ショルダープレス', points: '肘を伸ばす', intensity: 3, description: '両手を上に押し上げながら歩きます' },
  { id: '6', element: 'ロワーボディ', category: '脚', name: 'サイドステップ', points: '横に移動', intensity: 2, description: 'カニのように横向きに歩きます' },
  { id: '7', element: 'ロワーボディ', category: '脚', name: 'ランジウォーク', points: '腰を落とす', intensity: 4, description: '一歩ごとに深く沈み込みます' },
  { id: '8', element: 'コーディネーション', category: '複合', name: '手拍子ウォーク', points: 'リズム良く', intensity: 2, description: '足踏みに合わせて手拍子をします' },
  { id: '9', element: '筋コンディショニング', category: '腹筋', name: 'ツイストウォーク', points: 'ウエストを捻る', intensity: 3, description: '上半身を左右に捻りながら歩きます' },
  { id: '10', element: '筋コンディショニング', category: '背筋', name: 'バックウォーク', points: '後ろを確認', intensity: 2, description: '後ろ向きに歩きます' },
  { id: '11', element: 'ウォーキング', category: 'リズム', name: 'スキップ', points: '弾むように', intensity: 4, description: '水中でのスキップ動作' },
  { id: '12', element: 'アッパーボディ', category: '胸', name: 'チェストプレス', points: '水を推す', intensity: 3, description: '胸の前で水を押し出します' },
  { id: '13', element: 'ロワーボディ', category: '股関節', name: 'オープンレッグ', points: '股関節を開く', intensity: 3, description: '脚を外側に回しながら歩きます' },
  { id: '14', element: 'コーディネーション', category: 'バランス', name: '片足立ち', points: 'ふらつかない', intensity: 2, description: '数秒間片足でバランスをとります' },
  { id: '15', element: '筋コンディショニング', category: '全身', name: 'ジャンプスクワット', points: '着地は静かに', intensity: 5, description: '水中でジャンプ動作を行います' },
];

export const DEFAULT_SETTINGS: GenerationSettings = {
  maxIntensity: 5,
  totalCount: 12,
  mode: 'random',
  selectedElements: [...DEFAULT_ELEMENTS],
  balanceRequirements: Object.fromEntries(DEFAULT_ELEMENTS.map(e => [e, 0])),
  templateSteps: []
};
