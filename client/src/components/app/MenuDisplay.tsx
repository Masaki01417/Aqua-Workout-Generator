import { useRef, useState } from 'react';
import { useApp } from '@/lib/StoreContext';
import { GeneratedMenuItem, Exercise } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Copy, FileOutput, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface MenuDisplayProps {
  items: GeneratedMenuItem[];
  onRegenerate: () => void;
  error?: string;
}

export function MenuDisplay({ items, onRegenerate, error }: MenuDisplayProps) {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  
  // Detail Modal State
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  const handleCopy = () => {
    if (items.length === 0) return;
    const text = items.map(i => `${i.time} ${i.exercise.element} - ${i.exercise.name} (${i.exercise.intensity}★)`).join('\n');
    navigator.clipboard.writeText(text);
    toast({ title: "コピーしました", description: "クリップボードにメニューをコピーしました。" });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCSV = () => {
    if (items.length === 0) return;
    const csvContent = "data:text/csv;charset=utf-8," 
      + "時間,要素,分類,種目名,強度,ポイント,説明\n"
      + items.map(i => `${i.time},${i.exercise.element},${i.exercise.category},${i.exercise.name},${i.exercise.intensity},${i.exercise.points},${i.exercise.description}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "aquawalk_menu.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRowClick = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    setDetailOpen(true);
  };

  return (
    <Card className="h-full border-none shadow-none bg-transparent flex flex-col">
      <CardHeader className="px-0 pt-0 pb-4">
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl font-bold text-primary">生成結果</CardTitle>
          <div className="flex gap-2 no-print">
             <Button variant="outline" size="sm" onClick={onRegenerate} disabled={!!error}>
              <RefreshCw className="mr-2 h-4 w-4" /> 再生成
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopy} disabled={items.length === 0}>
              <Copy className="mr-2 h-4 w-4" /> コピー
            </Button>
            <Button variant="outline" size="sm" onClick={handleCSV} disabled={items.length === 0}>
              <FileOutput className="mr-2 h-4 w-4" /> CSV
            </Button>
            <Button variant="default" size="sm" onClick={handlePrint} disabled={items.length === 0}>
              <Printer className="mr-2 h-4 w-4" /> 印刷
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="px-0 flex-1 overflow-auto">
        {error ? (
          <div className="p-4 border border-destructive/50 bg-destructive/10 text-destructive rounded-md">
            <h3 className="font-bold mb-1">エラーが発生しました</h3>
            <p className="text-sm">{error}</p>
          </div>
        ) : items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed rounded-md p-8">
            <p>メニューが生成されていません。</p>
            <p className="text-sm">条件を設定して「再生成」ボタンを押してください。</p>
          </div>
        ) : (
          <div ref={printRef} className="print-section bg-white p-4 rounded-md shadow-sm border print:shadow-none print:border-none">
            <div className="mb-4 hidden print:block">
              <h1 className="text-2xl font-bold mb-2">水中ウォーキング レッスンメニュー</h1>
              <p className="text-sm text-gray-500">作成日: {new Date().toLocaleDateString()}</p>
            </div>
            
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 print:bg-gray-100">
                  <TableHead className="w-[80px]">時間</TableHead>
                  <TableHead className="w-[100px]">要素</TableHead>
                  <TableHead className="w-[100px] hidden md:table-cell print:table-cell">分類</TableHead>
                  <TableHead className="font-bold text-primary">種目名</TableHead>
                  <TableHead className="w-[60px]">強度</TableHead>
                  <TableHead className="hidden md:table-cell print:table-cell">ポイント</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, idx) => (
                  <TableRow 
                    key={idx} 
                    className={`${item.exercise.id === 'cooldown' ? 'bg-blue-50/80 font-medium' : ''} cursor-pointer hover:bg-muted/50 transition-colors print:cursor-default`}
                    onClick={() => handleRowClick(item.exercise)}
                  >
                    <TableCell className="font-mono">{item.time}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.exercise.element}</TableCell>
                    <TableCell className="text-xs hidden md:table-cell print:table-cell">{item.exercise.category}</TableCell>
                    <TableCell className="font-medium text-base">
                      {item.exercise.name}
                      {item.exercise.id === 'cooldown' && (
                        <div className="text-xs font-normal text-muted-foreground mt-1 block print:hidden">
                          {item.exercise.points}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-yellow-500 text-xs">{'★'.repeat(item.exercise.intensity)}</span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell print:table-cell">
                      {item.exercise.points}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            <div className="mt-8 pt-4 border-t hidden print:block text-xs text-gray-400">
              Generated by AquaWalk Pro
            </div>
          </div>
        )}
      </CardContent>

      {/* Detail View Dialog (Reused from ExerciseManager for consistency) */}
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
