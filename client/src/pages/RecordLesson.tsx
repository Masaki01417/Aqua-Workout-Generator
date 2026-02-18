import { useState, useMemo } from 'react';
import { useApp } from '@/lib/StoreContext';
import { Exercise, LessonRecord, GeneratedMenuItem, DEFAULT_ELEMENTS, normalizeElement } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, GripVertical, Search, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocation } from 'wouter';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export default function RecordLesson() {
  const { exercises, addLessonRecord, addExercise } = useApp();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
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
  const [newExerciseData, setNewExerciseData] = useState<Partial<Exercise>>({
    element: DEFAULT_ELEMENTS[0],
    category: '',
    name: '',
    intensity: 1,
    points: '',
    description: '',
    method: ''
  });

  const filteredExercises = useMemo(() => {
    if (!searchQuery) return [];
    const lower = searchQuery.toLowerCase();
    return exercises.filter(ex => 
      ex.name.toLowerCase().includes(lower) || 
      ex.element.toLowerCase().includes(lower)
    ).slice(0, 10);
  }, [searchQuery, exercises]);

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

    // Add to current list (we need an ID even if not in DB, so we generate one temp if not adding to DB, 
    // but here we just simulate adding it. If added to DB, it gets a real ID. 
    // If NOT added to DB, we still need an ID for the record. 
    // Let's just generate one.
    const newId = crypto.randomUUID();
    const fullEx = { ...ex, id: newId };
    
    handleAddExercise(fullEx);
    setShowAddModal(false);
    setNewExerciseData({
        element: DEFAULT_ELEMENTS[0],
        category: '',
        name: '',
        intensity: 1,
        points: '',
        description: '',
        method: ''
    });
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

  const handleTimeChange = (index: number, time: string) => {
    setSelectedExercises(prev => prev.map((item, i) => i === index ? { ...item, time } : item));
  };

  const handleSave = () => {
    if (selectedExercises.length === 0) {
      toast({ variant: "destructive", title: "エラー", description: "種目が1つもありません" });
      return;
    }

    const record: LessonRecord = {
      id: crypto.randomUUID(),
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

    addLessonRecord(record);
    toast({ title: "保存完了", description: "レッスン記録を保存しました" });
    setLocation('/history');
  };

  return (
    <div className="container mx-auto p-4 max-w-3xl pb-24">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">レッスンを記録</h1>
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
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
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
                />
              </div>
              
              {searchQuery && (
                <div className="border rounded-md bg-white shadow-sm mt-2 max-h-60 overflow-y-auto z-10">
                  {filteredExercises.length > 0 ? (
                    filteredExercises.map(ex => (
                      <div 
                        key={ex.id} 
                        className="p-2 hover:bg-muted cursor-pointer flex justify-between items-center"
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

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t flex justify-center z-50">
         <Button size="lg" className="w-full max-w-md shadow-lg" onClick={handleSave}>
           <Save className="mr-2 h-5 w-5" /> 記録を保存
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
                <Label>分類</Label>
                <Input value={newExerciseData.category} onChange={e => setNewExerciseData({...newExerciseData, category: e.target.value})} placeholder="例: 基本" />
            </div>
            <div className="space-y-2">
                <Label>種目名</Label>
                <Input value={newExerciseData.name} onChange={e => setNewExerciseData({...newExerciseData, name: e.target.value})} placeholder="種目名" />
            </div>
            <div className="space-y-2">
                <Label>強度 (1-5)</Label>
                <Input type="number" min="1" max="5" value={newExerciseData.intensity} onChange={e => setNewExerciseData({...newExerciseData, intensity: Number(e.target.value)})} />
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
