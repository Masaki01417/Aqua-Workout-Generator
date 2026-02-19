export type ExerciseElement = string;
export type ExerciseCategory = string;
export type ExerciseIntensity = number; // 1-5
export type LessonType = '通常' | 'ミット' | '定位置' | 'ヌードル' | 'ダンベル';

export interface Exercise {
  id: string;
  element: ExerciseElement; // Main Category (主軸カテゴリー)
  category: ExerciseCategory; // Sub Category (サブ表記) - Renamed in UI, keep key for compatibility
  name: string;
  points: string;
  intensity: ExerciseIntensity;
  description: string;
  method?: string; 
  lessonType?: LessonType; 
}

export type GenerationMode = 'random' | 'balance' | 'template';
export type ConfigurationMode = 'standard' | 'mountain';

export interface ElementRequirement {
  element: ExerciseElement;
  minCount: number;
}

export interface TemplateStep {
  id: string;
  element: ExerciseElement;
  duration?: string; // Optional override
}

export interface LessonRecord {
  id: string;
  date: string; // ISO date string
  title: string;
  mode: GenerationMode;
  maxIntensity: ExerciseIntensity;
  totalCount: number;
  selectedElements: ExerciseElement[];
  exercises: GeneratedMenuItem[];
  notes: string;
  participants?: number;
  durationMinutes: number;
  lessonType?: LessonType; // New field
}

export interface GenerationSettings {
  maxIntensity: ExerciseIntensity;
  totalCount: number;
  mode: GenerationMode;
  configurationMode: ConfigurationMode;
  lessonType: LessonType; // New field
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
  "有酸素",
  "上半身（筋刺激）",
  "下半身（筋刺激）",
  "体幹",
  "バランス",
  "脳トレ",
  "関節可動域",
  "コンビネーション"
];

export const SUB_CATEGORIES: Record<string, string[]> = {
  "上半身（筋刺激）": ["胸", "上腕", "肩", "肩甲骨"],
  "下半身（筋刺激）": ["前もも", "もも裏", "内もも", "臀部", "ふくらはぎ", "すね"],
  "体幹": ["腹部", "背部", "骨盤"],
  "コンビネーション": ["上半身＋下半身", "下半身＋体幹", "上半身＋体幹", "全身連動"]
};

export const LESSON_TYPES: LessonType[] = ['通常', 'ミット', '定位置', 'ヌードル', 'ダンベル'];

// Helper to normalize element names (e.g. for imports)
export function normalizeElement(element: string): string {
  // Map old elements to new 8 main categories or special categories (WarmUp/CoolDown)
  
  // Special Cases (WarmUp/CoolDown) - Keep distinct from Main 8
  if (element === "基本移動" || element === "ウォーキング") return "基本移動";
  if (element === "クールダウン" || element === "呼吸" || element === "呼吸系") return "クールダウン";

  // Mappings to Main 8
  if (element === "その場トレーニング" || element === "その場でのトレーニング" || element === "定位置トレーニング") {
    // "定位置" is now a LessonType. The element should be mapped to body part or function.
    // Default to 'コンビネーション' or specific if known.
    return "コンビネーション"; 
  }
  
  if (element === "指・神経刺激") return "脳トレ";
  if (element === "抵抗操作") return "コンビネーション";
  
  // Tool-based elements -> Map to body part/function (LessonType handles the tool aspect)
  if (element === "ミット") return "上半身（筋刺激）"; 
  if (element === "ヌードル") return "バランス"; 
  if (element === "水中ダンベル") return "上半身（筋刺激）"; 

  // Check if it's already one of the valid ones
  if (DEFAULT_ELEMENTS.includes(element)) return element;

  return element; // Fallback
}

// Comprehensive list of exercises mapping to the new 15 elements
export const INITIAL_EXERCISES: Exercise[] = [
  // --- 基本移動 (Basic Movement) - WARM UP ONLY (LessonType: 通常) ---
  { id: 'w-1', element: '基本移動', category: '基本', name: '前歩き（基本）', points: '背筋を伸ばす・目線は遠く', intensity: 1, description: '基本の姿勢で前へ歩きます。踵から着地し、つま先で蹴り出します。', lessonType: '通常' },
  { id: 'w-2', element: '基本移動', category: '基本', name: '後ろ歩き', points: 'つま先から着地', intensity: 2, description: '腰が引けないように注意して後ろへ歩きます。', lessonType: '通常' },
  { id: 'w-3', element: '基本移動', category: '基本', name: '横歩き（サイドウォーク）', points: '進行方向を向く', intensity: 2, description: 'カニのように横向きに歩きます。脚が交差しないように。', lessonType: '通常' },
  { id: 'w-4', element: '基本移動', category: '変化', name: '大股歩き（ロングストライド）', points: 'ダイナミックに', intensity: 3, description: '普段より歩幅を大きく広げて歩きます。', lessonType: '通常' },
  { id: 'w-5', element: '基本移動', category: '変化', name: 'スローウォーク', points: 'バランスを保つ', intensity: 3, description: 'ゆっくりとした動作で、水の抵抗を感じながら歩きます。', lessonType: '通常' },
  { id: 'w-6', element: '基本移動', category: '変化', name: 'ニーアップウォーク', points: '膝を高く', intensity: 3, description: '膝をおへその高さまで引き上げて歩きます。', lessonType: '通常' },
  { id: 'w-7', element: '基本移動', category: '変化', name: 'ヒールアップウォーク', points: 'つま先立ち', intensity: 2, description: '踵を上げたまま、つま先だけで歩きます（ふくらはぎ刺激）。', lessonType: '通常' },
  { id: 'w-8', element: '基本移動', category: '変化', name: 'トゥアップウォーク', points: '踵歩き', intensity: 2, description: 'つま先を上げたまま、踵だけで歩きます（すね刺激）。', lessonType: '通常' },

  // --- コンビネーション (Combination) ---
  { id: 'c-1', element: 'コンビネーション', category: '手足連動', name: '手拍子ウォーク', points: 'リズム良く', intensity: 2, description: '足踏みや歩行に合わせて、体の前や後ろ、脚の下で手拍子。', lessonType: '通常' },
  { id: 'c-2', element: 'コンビネーション', category: '手足連動', name: 'ニーアップ＋対角肘タッチ', points: '体を捻る', intensity: 3, description: '上げた膝と反対側の肘を近づけるように歩きます。', lessonType: '通常' },
  { id: 'c-3', element: 'コンビネーション', category: '複合', name: 'レッグカール＋チェストプレス', points: '胸を開く・閉じる', intensity: 3, description: '踵をお尻に近づけると同時に、腕を前へ押し出します。', lessonType: '通常' },
  { id: 'resis-1', element: 'コンビネーション', category: '抵抗', name: 'パドルウォーク', points: '手のひらで押す', intensity: 3, description: '手のひらを進行方向に向け、水の抵抗を最大にして歩きます。', lessonType: '通常' }, // Moved from Resistance

  // --- バランス (Balance) ---
  { id: 'b-1', element: 'バランス', category: '静止', name: '片足立ち（フラミンゴ）', points: '軸足を安定', intensity: 2, description: '片足で立ち、もう一方の足を軸足に添えてバランスをキープ。', lessonType: '通常' },
  { id: 'b-2', element: 'バランス', category: '移動', name: 'タンデムウォーク', points: '一直線上を歩く', intensity: 2, description: '綱渡りのように、踵とつま先を一直線につけて歩きます。', lessonType: '通常' },
  { id: 'b-3', element: 'バランス', category: '動的', name: 'スケーティング', points: '重心移動', intensity: 3, description: 'スピードスケートのように体を斜め前に滑らせるように移動。', lessonType: '通常' },
  { id: 'noodle-1', element: 'バランス', category: 'ヌードル', name: 'ヌードル跨ぎ', points: '浮力制御', intensity: 3, description: 'ヌードルに跨り、バランスを取りながら自転車漕ぎをします。', lessonType: 'ヌードル' }, // LessonType: Noodle

  // --- 上半身（筋刺激） (Upper Body) ---
  { id: 'u-1', element: '上半身（筋刺激）', category: '腕・肩', name: 'ダブルアームプル', points: '水をかく', intensity: 3, description: '両手で同時に水を後ろへかき、進みます。', lessonType: '通常' },
  { id: 'u-2', element: '上半身（筋刺激）', category: '胸・背中', name: 'ブレストアーム（平泳ぎ手）', points: '大きく円を描く', intensity: 2, description: '平泳ぎの手の動きで、胸と背中を使います。', lessonType: '通常' },
  { id: 'u-3', element: '上半身（筋刺激）', category: '肩', name: 'ショルダープレスウォーク', points: '頭上へ押す', intensity: 3, description: '手のひらを上に向け、水を持ち上げるように腕を伸ばします。', lessonType: '通常' },
  { id: 'u-4', element: '上半身（筋刺激）', category: '腕', name: 'バイセプスカールウォーク', points: '力こぶを作る', intensity: 2, description: '手のひらを上に向け、肘を曲げて水をすくい上げます。', lessonType: '通常' },
  { id: 'mitt-1', element: '上半身（筋刺激）', category: 'ミット', name: 'ミットプッシュ', points: '水を重く捉える', intensity: 4, description: 'アクアミットを装着し、水を強く押します。', lessonType: 'ミット' }, // LessonType: Mitt
  { id: 'dumb-1', element: '上半身（筋刺激）', category: 'ダンベル', name: 'ダンベルアームカール', points: '浮力に抗う', intensity: 4, description: '水中ダンベルを沈めながら、腕の曲げ伸ばしを行います。', lessonType: 'ダンベル' }, // LessonType: Dumbbell

  // --- 下半身（筋刺激） (Lower Body) ---
  { id: 'l-1', element: '下半身（筋刺激）', category: '太もも', name: 'ランジウォーク', points: '深く沈む', intensity: 4, description: '一歩踏み出すごとに腰を落とし、太ももに負荷をかけます。', lessonType: '通常' },
  { id: 'l-2', element: '下半身（筋刺激）', category: 'お尻', name: 'バックキックウォーク', points: 'お尻を締める', intensity: 3, description: '脚を後ろに蹴り上げながら歩き、大臀筋を刺激します。', lessonType: '通常' },
  { id: 'l-3', element: '下半身（筋刺激）', category: '内転筋', name: 'クロスウォーク', points: '脚を交差', intensity: 3, description: '脚を前でクロスさせながら歩き、内ももを刺激します。', lessonType: '通常' },
  { id: 'stat-1', element: '下半身（筋刺激）', category: '脚', name: 'その場足踏み', points: '腿上げ', intensity: 2, description: '移動せず、その場で高く腿を上げます。', lessonType: '定位置' }, // LessonType: Stationary

  // --- 体幹 (Core) ---
  { id: 'core-1', element: '体幹', category: '腹筋', name: 'ツイストウォーク', points: 'ウエストを絞る', intensity: 3, description: '一歩ごとに上半身を左右に大きく捻ります。', lessonType: '通常' },
  { id: 'core-2', element: '体幹', category: '腹筋', name: 'ハイニーマーチ（その場）', points: 'お腹を引き上げる', intensity: 4, description: 'その場で膝を高く引き上げ、腹筋下部を意識します。', lessonType: '定位置' }, // Stationary could be here too
  { id: 'core-3', element: '体幹', category: '側屈', name: 'サイドベンドウォーク', points: '体側を伸ばす', intensity: 2, description: '歩きながら上体を左右に傾け、脇腹を伸縮させます。', lessonType: '通常' },
  { id: 'stat-2', element: '体幹', category: '体幹', name: '壁つかまりプランク', points: '体一直線', intensity: 3, description: '壁につかまり、体を浮かせて一直線に保ちます。', lessonType: '定位置' }, // LessonType: Stationary

  // --- 有酸素 (Aerobic) ---
  { id: 'aero-1', element: '有酸素', category: '全身持久力', name: 'ジョギング', points: 'リズミカルに', intensity: 4, description: '水中での軽いランニング動作。腕もしっかり振ります。', lessonType: '通常' },
  { id: 'aero-2', element: '有酸素', category: '全身持久力', name: 'ハイピッチウォーク', points: '回転数を上げる', intensity: 4, description: '歩幅を小さくし、足の回転を速くして歩きます。', lessonType: '通常' },
  { id: 'aero-3', element: '有酸素', category: 'ジャンプ', name: 'ケンケン（片足ジャンプ）', points: '軽く弾む', intensity: 5, description: '片足でホップしながら進みます。', lessonType: '通常' },
  { id: 'l-4', element: '有酸素', category: 'ふくらはぎ', name: 'ジャンプ動作（小）', points: '足首を使う', intensity: 4, description: '小さく連続ジャンプしながら前進します。', lessonType: '通常' },
  { id: 'resis-2', element: '有酸素', category: 'スピード', name: 'ダッシュ＆ストップ', points: '急激に動く', intensity: 5, description: '数歩ダッシュして急停止し、水の慣性抵抗を感じます。', lessonType: '通常' },
  { id: 'resis-3', element: '有酸素', category: '回転', name: 'スピニング', points: '軸を保つ', intensity: 4, description: 'その場で回転し、水の渦を作ります。', lessonType: '定位置' }, // LessonType: Stationary

  // --- 脳トレ (Brain Training) ---
  { id: 'br-1', element: '脳トレ', category: 'マルチタスク', name: '後出しジャンケン', points: '考えながら', intensity: 2, description: 'インストラクターの手に対して「負ける」手を出しながら歩きます。', lessonType: '通常' },
  { id: 'br-2', element: '脳トレ', category: '計算', name: '計算ウォーク', points: '頭を使う', intensity: 2, description: '簡単な計算（100-3ずつ等）をしながら歩きます。', lessonType: '通常' },
  { id: 'br-3', element: '脳トレ', category: '左右異動作', name: '右手三角・左手四角', points: '混乱を楽しむ', intensity: 2, description: '手で異なる図形を描きながら歩きます。', lessonType: '通常' },
  { id: 'fin-1', element: '脳トレ', category: '指先', name: 'グーパーウォーク', points: '指先まで意識', intensity: 2, description: '手の中で「グー」「パー」を繰り返しながら歩きます。', lessonType: '通常' }, // Moved from Fingers
  { id: 'fin-2', element: '脳トレ', category: '反応', name: '変則リズム歩行', points: '変化に対応', intensity: 3, description: '「1・2・3」で止まる、など不規則なリズムで歩きます。', lessonType: '通常' }, // Moved from Fingers

  // --- 関節可動域 (ROM) - New Category ---
  { id: 'rom-1', element: '関節可動域', category: '肩', name: 'ショルダーサークル', points: '大きく回す', intensity: 2, description: '歩きながら肩を大きく回します。', lessonType: '通常' },
  { id: 'rom-2', element: '関節可動域', category: '股関節', name: '股関節回旋ウォーク', points: '外から内へ', intensity: 2, description: '膝を高く上げて、外側から内側へ回しながら歩きます。', lessonType: '通常' },

  // --- クールダウン (Cool Down) - EXCLUDED FROM MAIN ---
  { id: 'cd-1', element: 'クールダウン', category: '整理体操', name: '全身リラックス', points: '力を抜く', intensity: 1, description: '水の浮力を感じながら全身の力を抜き、リラックスします。', lessonType: '通常' },
  { id: 'cd-2', element: 'クールダウン', category: '整理体操', name: 'ふくらはぎストレッチ', points: '踵を押し出す', intensity: 1, description: '壁に手をつき、片足を後ろに引いてふくらはぎを伸ばします。', lessonType: '通常' },
  { id: 'cd-3', element: 'クールダウン', category: '整理体操', name: '肩甲骨ストレッチ', points: '背中を広げる', intensity: 1, description: '体の前で手を組み、背中を丸めて肩甲骨周りを伸ばします。', lessonType: '通常' },
  { id: 'res-1', element: 'クールダウン', category: '呼吸', name: 'ブレスコントロール', points: '長く吐く', intensity: 1, description: '水面付近で「ブクブク」と息を吐き、「パッ」と吸うリズム練習。', lessonType: '通常' }, // Moved from Respiratory
  { id: 'res-2', element: 'クールダウン', category: '循環', name: '深呼吸＆ストレッチ', points: '胸を広げる', intensity: 1, description: '立ち止まって大きく深呼吸し、酸素を取り込みます。', lessonType: '通常' }, // Moved from Respiratory
];

export const DEFAULT_SETTINGS: GenerationSettings = {
  maxIntensity: 5,
  totalCount: 12,
  mode: 'random',
  configurationMode: 'standard',
  lessonType: '通常', // Default
  selectedElements: [...DEFAULT_ELEMENTS],
  balanceRequirements: Object.fromEntries(DEFAULT_ELEMENTS.map(e => [e, 0])),
  templateSteps: []
};
