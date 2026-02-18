import { useState } from 'react';
import { useApp } from '@/lib/StoreContext';
import { Exercise, DEFAULT_ELEMENTS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Trash2, Edit, Plus, Upload, Download, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export function ExerciseManager() {
  const { exercises, addExercise, updateExercise, deleteExercise, resetDB, importExercises } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState<Partial<Exercise>>({
    element: DEFAULT_ELEMENTS[0],
    category: '',
    name: '',
    points: '',
    intensity: 1,
    description: ''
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
        description: ''
      });
    }
    setIsOpen(true);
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
      + "ID,要素,分類,種目名,ポイント,強度,説明\n"
      + exercises.map(e => `${e.id},${e.element},${e.category},${e.name},${e.points},${e.intensity},${e.description}`).join("\n");
    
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
        const [id, element, category, name, points, intensity, description] = line.split(',');
        newExercises.push({
          id: id || crypto.randomUUID(),
          element,
          category,
          name,
          points,
          intensity: parseInt(intensity) || 1,
          description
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
                <TableRow key={ex.id}>
                  <TableCell className="font-medium">{ex.element}</TableCell>
                  <TableCell>{ex.category}</TableCell>
                  <TableCell>{ex.name}</TableCell>
                  <TableCell>
                    <span className="flex text-yellow-500">
                      {'★'.repeat(ex.intensity)}
                      <span className="text-gray-300">{'★'.repeat(5 - ex.intensity)}</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{ex.points}</TableCell>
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

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? '種目を編集' : '新しい種目'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="element" className="text-right">要素</Label>
              <Select 
                value={formData.element} 
                onValueChange={(v) => setFormData({...formData, element: v})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="要素を選択" />
                </SelectTrigger>
                <SelectContent>
                  {DEFAULT_ELEMENTS.map(elm => (
                    <SelectItem key={elm} value={elm}>{elm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right">分類</Label>
              <Input 
                id="category" 
                value={formData.category} 
                onChange={e => setFormData({...formData, category: e.target.value})} 
                className="col-span-3" 
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">種目名</Label>
              <Input 
                id="name" 
                value={formData.name} 
                onChange={e => setFormData({...formData, name: e.target.value})} 
                className="col-span-3" 
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="intensity" className="text-right">強度(1-5)</Label>
              <Input 
                id="intensity" 
                type="number" 
                min="1" 
                max="5" 
                value={formData.intensity} 
                onChange={e => setFormData({...formData, intensity: parseInt(e.target.value)})} 
                className="col-span-3" 
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="points" className="text-right">ポイント</Label>
              <Input 
                id="points" 
                value={formData.points} 
                onChange={e => setFormData({...formData, points: e.target.value})} 
                className="col-span-3" 
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">説明</Label>
              <Input 
                id="description" 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
                className="col-span-3" 
              />
            </div>
            <div className="flex justify-end pt-4">
              <Button type="submit">保存</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
