import { useState } from 'react';
import { useApp } from '@/lib/StoreContext';
import { Exercise, DEFAULT_ELEMENTS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, Edit, Plus, Upload, Download, RotateCcw, Eye } from 'lucide-react';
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
    if (editingId) {
      updateExercise(editingId, formData);
      toast({ title: "更新しました", description: "種目情報を更新しました。" });
    } else {
      addExercise(formData as Omit<Exercise, 'id'>);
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
        // Basic CSV parsing - note: this breaks if fields contain commas. 
        // For a robust app, use a CSV parser library. keeping simple for mockup.
        const [id, element, category, name, points, intensity, description, method] = line.split(',');
        newExercises.push({
          id: id || crypto.randomUUID(),
          element,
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
    <Card className="w-full h-full shadow-none border-0">
      <CardHeader className="px-0 pt-0">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-2xl font-bold text-primary">素材DB管理</CardTitle>
            <CardDescription>ウォーキング種目の登録・編集・削除を行います</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" /> CSV出力
            </Button>
            <div className="relative">
              <Button variant="outline" size="sm" className="relative cursor-pointer">
                <Upload className="mr-2 h-4 w-4" /> CSV取込
                <input 
                  type="file" 
                  accept=".csv" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handleImport}
                />
              </Button>
            </div>
            <Button variant="destructive" size="sm" onClick={() => {
              if (confirm('初期データに戻しますか？現在の変更は失われます。')) resetDB();
            }}>
              <RotateCcw className="mr-2 h-4 w-4" /> リセット
            </Button>
            <Button onClick={() => handleOpen()}>
              <Plus className="mr-2 h-4 w-4" /> 新規追加
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <div className="rounded-md border bg-card/50 backdrop-blur-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>要素</TableHead>
                <TableHead>分類</TableHead>
                <TableHead>種目名</TableHead>
                <TableHead>強度</TableHead>
                <TableHead className="hidden md:table-cell">ポイント</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exercises.map((ex) => (
                <TableRow 
                  key={ex.id} 
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={(e) => handleDetailOpen(ex, e)}
                >
                  <TableCell className="font-medium">{ex.element}</TableCell>
                  <TableCell>{ex.category}</TableCell>
                  <TableCell className="font-bold text-primary">{ex.name}</TableCell>
                  <TableCell>
                    <span className="flex text-yellow-500">
                      {'★'.repeat(ex.intensity)}
                      <span className="text-gray-300">{'★'.repeat(5 - ex.intensity)}</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground truncate max-w-[200px]">{ex.points}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleOpen(ex)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => deleteExercise(ex.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Edit/Create Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? '種目を編集' : '新しい種目'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-3 space-y-2">
                <Label htmlFor="name">種目名</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intensity">強度(1-5)</Label>
                <Input 
                  id="intensity" 
                  type="number" 
                  min="1" 
                  max="5" 
                  value={formData.intensity} 
                  onChange={e => setFormData({...formData, intensity: parseInt(e.target.value)})} 
                  required
                />
              </div>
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
              <Button type="submit">保存</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail View Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
               <span className="text-muted-foreground text-sm font-normal px-2 py-1 bg-muted rounded-full">
                 {selectedExercise?.element}
               </span>
               <span className="text-xl font-bold text-primary">
                 {selectedExercise?.name}
               </span>
            </DialogTitle>
            <DialogDescription>
               {selectedExercise?.category} ・ 強度 {selectedExercise?.intensity}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 py-2">
              <div className="bg-blue-50 p-3 rounded-md border border-blue-100">
                <h4 className="font-bold text-blue-800 mb-1 flex items-center">
                  <span className="mr-2">💡</span> ポイント
                </h4>
                <p className="text-blue-900">{selectedExercise?.points || 'なし'}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold border-b pb-1">説明・やり方</h4>
                {selectedExercise?.method ? (
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {selectedExercise.method}
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    {selectedExercise?.description || '説明はありません'}
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
