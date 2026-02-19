import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/StoreContext';
import { Exercise, LessonRecord, GeneratedMenuItem, DEFAULT_ELEMENTS, normalizeElement } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Save, GripVertical, Search, ArrowLeft, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useLocation } from 'wouter';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';


const DRAFT_KEY = 'aquawalk-record-draft';

// Helper functions
const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeDate = (dateStr: string) => {
    if (!dateStr) return getTodayString();
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }
    return dateStr;
};

export default function RecordLesson() {
  const { exercises, addLessonRecord, updateLessonRecord, lessonHistory, addExercise, isFavorite } = useApp();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // URL Params for Edit Mode
  const searchParams = new URLSearchParams(window.location.search);
  const editId = searchParams.get('edit');
  const isEditMode = !!editId;

  const [date, setDate] = useState(getTodayString());
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [participants, setParticipants] = useState<string>('');
  const [duration, setDuration] = useState<string>('30');
  
  // Optional / Collapsible
  const [mode, setMode] = useState<string>('random');
  const [maxIntensity, setMaxIntensity] = useState<string>('5');
  const [isOptionalOpen, setIsOptionalOpen] = useState(false);

  // Exercise List
  const [selectedExercises, setSelectedExercises] = useState<GeneratedMenuItem[]>([]);
  
  // Exercise Search / Add
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [categoryInputMode, setCategoryInputMode] = useState(false); // Toggle for dropdown/text
  
  const [newExerciseData, setNewExerciseData] = useState<Partial<Exercise>>({
    element: DEFAULT_ELEMENTS[0],
    category: '',
    name: '',
    intensity: 1,
    points: '',
    description: '',
    method: ''
  });

  // Extract Unique Categories for Dropdown
  const uniqueCategories = useMemo(() => {
    const cats = new Set(exercises.map(e => e.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [exercises]);

  // Load Data: Edit Mode
  useEffect(() => {
    if (!isEditMode || !editId) return;
    if (lessonHistory.length === 0) return; // Wait for data load

    const record = lessonHistory.find(r => r.id === editId);
    if (record) {
      setDate(normalizeDate(record.date)); 
      setTitle(record.title);
      setNotes(record.notes);
      setParticipants(record.participants ? String(record.participants) : '');
      setDuration(String(record.durationMinutes));
      setMode(record.mode);
      setMaxIntensity(String(record.maxIntensity));
      setSelectedExercises(record.exercises);
      
      if (record.mode !== 'random' || record.maxIntensity !== 5) {
          setIsOptionalOpen(true);
      }
    } else {
      // Only redirect if we are sure data is loaded and record is missing
      // But checking lessonHistory.length > 0 handles the wait
      toast({ variant: "destructive", title: "エラー", description: "指定された履歴が見つかりません" });
      setLocation('/history');
    }
  }, [editId, isEditMode, lessonHistory, setLocation]); // lessonHistory included but guarded by logic

  // Load Data: Draft (New Mode Only) - Run ONCE on mount
  useEffect(() => {
    if (isEditMode) return;
    
    const draft = localStorage.getItem(DRAFT_KEY);
    if (draft) {
      // Small delay to ensure UI is ready
      setTimeout(() => {
          if (confirm("作成中の下書きがあります。\n\n復元しますか？（キャンセルを押すと破棄されます）")) {
            try {
              const d = JSON.parse(draft);
              setDate(normalizeDate(d.date));
              setTitle(d.title || '');
              setNotes(d.notes || '');
              setParticipants(d.participants || '');
              setDuration(d.duration || '30');
              setMode(d.mode || 'random');
              setMaxIntensity(d.maxIntensity || '5');
              setSelectedExercises(d.selectedExercises || []);
              toast({ title: "下書きを復元しました" });
            } catch (e) {
              console.error("Draft restore failed", e);
              localStorage.removeItem(DRAFT_KEY);
            }
          } else {
            localStorage.removeItem(DRAFT_KEY);
            toast({ title: "下書きを破棄しました" });
          }
      }, 100);
    }
  }, [isEditMode]);

  const handleSaveDraft = () => {
    const draftData = {
      date, title, notes, participants, duration, mode, maxIntensity, selectedExercises
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
    toast({ title: "下書き保存完了", description: "次回作成時に復元できます" });
  };


  const handleAddExercise = (ex: Exercise) => {
    const newItem: GeneratedMenuItem = {
      time: '', // Optional time
      exercise: ex,
      durationSec: 0
    };
    setSelectedExercises(prev => [...prev, newItem]);
    setSearchQuery('');
    toast({ title: "追加しました", description: `${ex.name}をリストに追加しました` });
  };

  const favoriteExercisesList = useMemo(() => {
    return exercises.filter(ex => isFavorite(ex.id));
  }, [exercises, isFavorite]);

  const filteredExercises = useMemo(() => {
    if (!searchQuery) return [];
    const lower = searchQuery.toLowerCase();
    return exercises.filter(ex => 
      ex.name.toLowerCase().includes(lower) || 
      ex.element.toLowerCase().includes(lower) ||
      ex.category.toLowerCase().includes(lower)
    ).slice(0, 10);
  }, [searchQuery, exercises]);

  const handleCreateNewExercise = () => {
    // Validate
    if (!newExerciseData.name || !newExerciseData.category) {
      toast({ variant: "destructive", title: "エラー", description: "種目名と分類は必須です" });
      return;
    }

    const ex: Omit<Exercise, 'id'> = {
      element: normalizeElement(newExerciseData.element || DEFAULT_ELEMENTS[0]),
      category: newExerciseData.category!,
      name: newExerciseData.name!,
      intensity: Number(newExerciseData.intensity) || 1,
      points: newExerciseData.points || '',
      description: newExerciseData.description || '',
      method: newExerciseData.method || ''
    };

    // Ask if add to DB
    if (confirm("この種目を素材DBにも登録しますか？\n(キャンセルを押すと、この履歴のみで使用されます)")) {
      addExercise(ex);
    }

    const newId = crypto.randomUUID();
    const fullEx = { ...ex, id: newId };
    
    handleAddExercise(fullEx);
    setShowAddModal(false);
    // Reset form
    setNewExerciseData({
        element: DEFAULT_ELEMENTS[0],
        category: '',
        name: '',
        intensity: 1,
        points: '',
        description: '',
        method: ''
    });
    setCategoryInputMode(false);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(selectedExercises);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setSelectedExercises(items);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedExercises(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (selectedExercises.length === 0) {
      toast({ variant: "destructive", title: "エラー", description: "種目が1つもありません" });
      return;
    }

    const recordData: any = {
      date,
      title: title || `${date} のレッスン`,
      mode: mode as any,
      maxIntensity: Number(maxIntensity),
      totalCount: selectedExercises.length,
      selectedElements: [], // Optional
      exercises: selectedExercises,
      notes,
      participants: participants ? Number(participants) : undefined,
      durationMinutes: duration ? Number(duration) : 0
    };

    if (isEditMode && editId) {
        updateLessonRecord(editId, recordData);
        toast({ title: "更新完了", description: "レッスン記録を更新しました" });
    } else {
        recordData.id = crypto.randomUUID();
        addLessonRecord(recordData);
        toast({ title: "保存完了", description: "レッスン記録を保存しました" });
        // Clear draft
        localStorage.removeItem(DRAFT_KEY);
    }
    
    setLocation('/history');
  };

  const handleCancel = () => {
    if (isEditMode) {
        if (confirm("編集を破棄して戻りますか？")) {
            setLocation('/history');
        }
    } else {
        setLocation('/');
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-3xl pb-24">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={handleCancel}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">{isEditMode ? 'レッスン記録を編集' : 'レッスンを記録'}</h1>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>基本情報</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>日付</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="min-w-[150px]" />
              </div>
              <div className="space-y-2">
                <Label>所要時間 (分)</Label>
                <Input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="例: 30" />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>タイトル (任意)</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="例: 初級ウォーキングクラス" />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>参加者数 (任意)</Label>
                    <Input type="number" value={participants} onChange={e => setParticipants(e.target.value)} placeholder="人数" />
                </div>
            </div>

            <div className="space-y-2">
              <Label>メモ (任意)</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="気づきや反省点など..." />
            </div>

            <Collapsible open={isOptionalOpen} onOpenChange={setIsOptionalOpen}>
                <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full flex justify-between">
                        詳細設定 (モード・強度など)
                        {isOptionalOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-4 border-t mt-2">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>モード</Label>
                            <Select value={mode} onValueChange={setMode}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="random">ランダム</SelectItem>
                                    <SelectItem value="balance">バランス</SelectItem>
                                    <SelectItem value="template">テンプレート</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>強度上限</Label>
                            <Select value={maxIntensity} onValueChange={setMaxIntensity}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1,2,3,4,5].map(n => (
                                        <SelectItem key={n} value={String(n)}>★{n}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CollapsibleContent>
            </Collapsible>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>種目リスト</CardTitle>
            <div className="text-sm text-muted-foreground">{selectedExercises.length} 件</div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Add Exercise */}
            <div className="space-y-2 p-4 bg-muted/30 rounded-lg border">
              <Label>種目を追加</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="種目名または要素で検索..." 
                  className="pl-8"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onFocus={() => { if (!searchQuery) setSearchQuery(''); }} 
                />
              </div>
              
              {/* Search Result & Favorites Dropdown */}
              {(searchQuery || (favoriteExercisesList.length > 0 && !searchQuery)) && (
                <div className="border rounded-md bg-white shadow-sm mt-2 max-h-80 overflow-y-auto z-10">
                  {/* Favorites Section */}
                  {!searchQuery && favoriteExercisesList.length > 0 && (
                     <div className="border-b last:border-0">
                       <div className="bg-muted/30 px-3 py-1 text-xs font-semibold text-muted-foreground flex items-center">
                         <span className="text-yellow-500 mr-1">★</span> お気に入り ({favoriteExercisesList.length})
                       </div>
                       {favoriteExercisesList.slice(0, 10).map(ex => (
                          <div 
                            key={`fav-${ex.id}`} 
                            className="p-3 hover:bg-muted cursor-pointer flex justify-between items-center border-b last:border-0"
                            onClick={() => handleAddExercise(ex)}
                          >
                            <div>
                              <div className="font-bold text-sm text-primary">{ex.name}</div>
                              <div className="text-xs text-muted-foreground">{ex.element} / {ex.category}</div>
                            </div>
                            <span className="text-xs text-yellow-500 bg-yellow-50 px-2 py-0.5 rounded-full">{'★'.repeat(ex.intensity)}</span>
                          </div>
                       ))}
                     </div>
                  )}

                  {/* Search Results Section */}
                  {searchQuery && (
                      <div>
                        {filteredExercises.length > 0 ? (
                            filteredExercises.map(ex => (
                            <div 
                                key={ex.id} 
                                className="p-3 hover:bg-muted cursor-pointer flex justify-between items-center border-b last:border-0"
                                onClick={() => handleAddExercise(ex)}
                            >
                                <div>
                                <div className="font-bold text-sm">{ex.name}</div>
                                <div className="text-xs text-muted-foreground">{ex.element} / {ex.category}</div>
                                </div>
                                <span className="text-xs text-yellow-500">{'★'.repeat(ex.intensity)}</span>
                            </div>
                            ))
                        ) : (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                            見つかりません
                            <Button variant="link" onClick={() => setShowAddModal(true)} className="block mx-auto mt-1">
                                新規種目として作成
                            </Button>
                            </div>
                        )}
                      </div>
                  )}
                </div>
              )}
            </div>

            {/* List */}
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="exercises">
                {(provided) => (
                  <div 
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="space-y-2"
                  >
                    {selectedExercises.map((item, index) => (
                      <Draggable key={`${item.exercise.id}-${index}`} draggableId={`${item.exercise.id}-${index}`} index={index}>
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className="flex items-center gap-2 p-3 bg-card border rounded-md shadow-sm"
                          >
                            <div {...provided.dragHandleProps} className="text-muted-foreground cursor-move">
                              <GripVertical className="h-5 w-5" />
                            </div>
                            <div className="w-8 text-xs text-muted-foreground text-center font-mono">
                                {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-sm truncate">{item.exercise.name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {item.exercise.element} / {'★'.repeat(item.exercise.intensity)}
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveItem(index)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </CardContent>
        </Card>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-3 bg-background border-t flex justify-between gap-2 z-50 safe-area-inset-bottom">
         <Button variant="ghost" className="flex-1 px-2 text-xs sm:text-sm" onClick={handleCancel}>
            キャンセル
         </Button>
         {!isEditMode && (
             <Button variant="outline" className="flex-1 px-2 text-xs sm:text-sm border-dashed" onClick={handleSaveDraft}>
                下書き保存
             </Button>
         )}
         <Button className="flex-[2] px-4 shadow-lg text-xs sm:text-sm" onClick={handleSave}>
           <Save className="mr-2 h-4 w-4" /> {isEditMode ? '更新' : '保存'}
         </Button>
      </div>

      {/* New Exercise Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新規種目を作成</DialogTitle>
            <DialogDescription>履歴用の簡易作成です</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
                <Label>要素</Label>
                <Select 
                  value={newExerciseData.element} 
                  onValueChange={(v) => setNewExerciseData({...newExerciseData, element: v})}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DEFAULT_ELEMENTS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                  </SelectContent>
                </Select>
            </div>
            
            <div className="space-y-2">
                <Label className="flex justify-between items-center">
                    分類 
                    <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setCategoryInputMode(!categoryInputMode)}>
                        {categoryInputMode ? '一覧から選択' : '手入力する'}
                    </Button>
                </Label>
                {categoryInputMode ? (
                    <Input 
                        value={newExerciseData.category} 
                        onChange={e => setNewExerciseData({...newExerciseData, category: e.target.value})} 
                        placeholder="例: オリジナル" 
                        autoFocus
                    />
                ) : (
                    <Select 
                        value={newExerciseData.category} 
                        onValueChange={(v) => {
                            if (v === 'custom_input') {
                                setCategoryInputMode(true);
                            } else {
                                setNewExerciseData({...newExerciseData, category: v});
                            }
                        }}
                    >
                        <SelectTrigger><SelectValue placeholder="選択してください" /></SelectTrigger>
                        <SelectContent>
                            {uniqueCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            <SelectItem value="custom_input" className="text-muted-foreground font-bold">＋ 新規入力...</SelectItem>
                        </SelectContent>
                    </Select>
                )}
            </div>

            <div className="space-y-2">
                <Label>種目名</Label>
                <Input value={newExerciseData.name} onChange={e => setNewExerciseData({...newExerciseData, name: e.target.value})} placeholder="種目名" />
            </div>
            <div className="space-y-2">
                <Label>強度 (1-5)</Label>
                <Select 
                    value={String(newExerciseData.intensity)} 
                    onValueChange={(v) => setNewExerciseData({...newExerciseData, intensity: Number(v)})}
                >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {[1,2,3,4,5].map(n => <SelectItem key={n} value={String(n)}>★{n}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreateNewExercise}>追加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
