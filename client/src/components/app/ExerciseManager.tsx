import { useState } from 'react';
import { useApp } from '@/lib/StoreContext';
import { Exercise, DEFAULT_ELEMENTS, normalizeElement } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, Edit, Plus, Upload, Download, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ExerciseManager() {
  const { exercises, addExercise, updateExercise, deleteExercise, resetDB, importExercises } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  
  // Detail Modal State
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState<Partial<Exercise>>({
    element: DEFAULT_ELEMENTS[0],
    category: '',
    name: '',
    points: '',
    intensity: 1,
    description: '',
    method: ''
  });

  const handleOpen = (exercise?: Exercise) => {
    if (exercise) {
      setEditingId(exercise.id);
      setFormData(exercise);
    } else {
      setEditingId(null);
      setFormData({
        element: DEFAULT_ELEMENTS[0],
        category: '',
        name: '',
        points: '',
        intensity: 1,
        description: '',
        method: ''
      });
    }
    setIsOpen(true);
  };

  const handleDetailOpen = (exercise: Exercise, e: React.MouseEvent) => {
    // Prevent opening detail when clicking edit/delete buttons
    if ((e.target as HTMLElement).closest('button')) return;
    
    setSelectedExercise(exercise);
    setDetailOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Normalize element just in case
    const normalizedData = {
        ...formData,
        element: normalizeElement(formData.element || '')
    };

    if (editingId) {
      updateExercise(editingId, normalizedData);
      toast({ title: "更新しました", description: "種目情報を更新しました。" });
    } else {
      addExercise(normalizedData as Omit<Exercise, 'id'>);
      toast({ title: "追加しました", description: "新しい種目を追加しました。" });
    }
    setIsOpen(false);
  };

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "ID,要素,分類,種目名,ポイント,強度,説明,やり方(詳細)\n"
      + exercises.map(e => `${e.id},${e.element},${e.category},${e.name},${e.points},${e.intensity},${e.description},${e.method || ''}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "aquawalk_exercises.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      // Skip header
      const newExercises: Exercise[] = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const [id, element, category, name, points, intensity, description, method] = line.split(',');
        newExercises.push({
          id: id || crypto.randomUUID(),
          element: normalizeElement(element),
          category,
          name,
          points,
          intensity: parseInt(intensity) || 1,
          description,
          method: method || ''
        });
      }
      importExercises(newExercises);
      toast({ title: "インポート完了", description: `${newExercises.length}件のデータを読み込みました。` });
    };
    reader.readAsText(file);
  };

  return (
    <Card className="w-full h-full shadow-none border-0 flex flex-col">
      <CardHeader className="px-0 pt-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <CardTitle className="text-2xl font-bold text-primary">素材DB管理</CardTitle>
            <CardDescription>種目の登録・編集・削除</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <Button variant="outline" size="sm" onClick={handleExport} className="flex-1 md:flex-none">
              <Download className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">CSV出力</span>
            </Button>
            <div className="relative flex-1 md:flex-none">
              <Button variant="outline" size="sm" className="relative cursor-pointer w-full">
                <Upload className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">CSV取込</span>
                <input 
                  type="file" 
                  accept=".csv" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handleImport}
                />
              </Button>
            </div>
            <Button variant="destructive" size="sm" className="flex-1 md:flex-none" onClick={() => {
              if (confirm('初期データに戻しますか？現在の変更は失われます。')) resetDB();
            }}>
              <RotateCcw className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">リセット</span>
            </Button>
            <Button onClick={() => handleOpen()} className="flex-1 md:flex-none">
              <Plus className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">新規</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="px-0 flex-1 overflow-hidden">
        <div className="rounded-md border bg-card/50 backdrop-blur-sm h-full overflow-auto">
           {/* Desktop Table View */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">要素</TableHead>
                  <TableHead className="w-[100px]">分類</TableHead>
                  <TableHead>種目名</TableHead>
                  <TableHead className="w-[100px]">強度</TableHead>
                  <TableHead className="hidden lg:table-cell">ポイント</TableHead>
                  <TableHead className="text-right w-[100px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exercises.map((ex) => (
                  <TableRow 
                    key={ex.id} 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={(e) => handleDetailOpen(ex, e)}
                  >
                    <TableCell className="font-medium text-xs">{ex.element}</TableCell>
                    <TableCell className="text-xs">{ex.category}</TableCell>
                    <TableCell className="font-bold text-primary">{ex.name}</TableCell>
                    <TableCell>
                      <span className="flex text-yellow-500 text-xs">
                        {'★'.repeat(ex.intensity)}
                        <span className="text-gray-300">{'★'.repeat(5 - ex.intensity)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground truncate max-w-[200px] text-xs">{ex.points}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpen(ex)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteExercise(ex.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

           {/* Mobile Card View */}
           <div className="md:hidden p-4 space-y-3">
             {exercises.map((ex) => (
               <div 
                  key={ex.id}
                  className="bg-card border rounded-lg p-4 shadow-sm active:scale-[0.99] transition-transform"
                  onClick={(e) => handleDetailOpen(ex, e as any)}
               >
                 <div className="flex justify-between items-start mb-2">
                   <div className="flex gap-2 flex-wrap">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {ex.element}
                      </span>
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {ex.category}
                      </span>
                   </div>
                   <div className="flex text-yellow-500 text-sm tracking-tighter">
                      {'★'.repeat(ex.intensity)}
                      <span className="text-muted/30">{'★'.repeat(5-ex.intensity)}</span>
                   </div>
                 </div>
                 
                 <h3 className="font-bold text-lg mb-1">{ex.name}</h3>
                 <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{ex.points}</p>
                 
                 <div className="flex justify-end gap-2 border-t pt-2">
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleOpen(ex); }}>
                      <Edit className="h-4 w-4 mr-1" /> 編集
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); deleteExercise(ex.id); }}>
                      <Trash2 className="h-4 w-4 mr-1" /> 削除
                    </Button>
                 </div>
               </div>
             ))}
           </div>
        </div>
      </CardContent>

      {/* Edit/Create Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? '種目を編集' : '新しい種目'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="element">要素</Label>
                <Select 
                  value={formData.element} 
                  onValueChange={(v) => setFormData({...formData, element: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="要素を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEFAULT_ELEMENTS.map(elm => (
                      <SelectItem key={elm} value={elm}>{elm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">分類</Label>
                <Input 
                  id="category" 
                  value={formData.category} 
                  onChange={e => setFormData({...formData, category: e.target.value})} 
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">種目名</Label>
              <Input 
                id="name" 
                value={formData.name} 
                onChange={e => setFormData({...formData, name: e.target.value})} 
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label>強度 (★1-5)</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFormData({...formData, intensity: star})}
                    className={`text-2xl transition-transform hover:scale-110 focus:outline-none ${
                      (formData.intensity || 0) >= star ? 'text-yellow-500' : 'text-gray-300'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input type="hidden" name="intensity" value={formData.intensity} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="points">ポイント (一覧に表示)</Label>
              <Input 
                id="points" 
                value={formData.points} 
                onChange={e => setFormData({...formData, points: e.target.value})} 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">簡単な説明 (一覧に表示)</Label>
              <Input 
                id="description" 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="method">やり方・詳細説明 (詳細画面で優先表示)</Label>
              <Textarea 
                id="method" 
                className="min-h-[100px]"
                placeholder="詳細な動作説明などを入力..."
                value={formData.method || ''} 
                onChange={e => setFormData({...formData, method: e.target.value})} 
              />
            </div>

            <DialogFooter>
              <Button type="submit" className="w-full md:w-auto">保存</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail View Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-md max-h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="flex flex-col gap-2">
               <div className="flex items-center gap-2 flex-wrap">
                 <span className="text-xs font-normal px-2 py-1 bg-muted rounded-full text-muted-foreground">
                   {selectedExercise?.element}
                 </span>
                 <span className="text-xs font-normal px-2 py-1 bg-muted rounded-full text-muted-foreground">
                   {selectedExercise?.category}
                 </span>
                 <span className="text-xs font-bold text-yellow-500 ml-auto">
                   {'★'.repeat(selectedExercise?.intensity || 0)}
                 </span>
               </div>
               <span className="text-xl font-bold text-primary leading-tight">
                 {selectedExercise?.name}
               </span>
            </DialogTitle>
            <DialogDescription className="hidden">Exercise Details</DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 px-6 py-2">
            <div className="space-y-6 pb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <h4 className="font-bold text-blue-800 mb-2 flex items-center">
                  <span className="mr-2">💡</span> ポイント
                </h4>
                <p className="text-blue-900 leading-relaxed font-medium">
                  {selectedExercise?.points || 'なし'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold border-b pb-2 text-lg">説明・やり方</h4>
                {selectedExercise?.method ? (
                  <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
                    {selectedExercise.method}
                  </p>
                ) : (
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedExercise?.description || '説明はありません'}
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
          
          <div className="p-4 border-t bg-muted/10">
            <Button className="w-full" onClick={() => setDetailOpen(false)}>閉じる</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
