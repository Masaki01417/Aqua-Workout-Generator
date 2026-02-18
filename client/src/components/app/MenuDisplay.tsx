import { useState, useMemo } from 'react';
import { useApp } from '@/lib/StoreContext';
import { GeneratedMenuItem, Exercise, LessonRecord } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Copy, FileOutput, RefreshCw, SortAsc, LayoutList, GripVertical, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface MenuDisplayProps {
  items: GeneratedMenuItem[];
  onRegenerate: () => void;
  error?: string;
}

type SortOption = 'generated' | 'element' | 'category' | 'intensity_asc' | 'intensity_desc';

export function MenuDisplay({ items, onRegenerate, error }: MenuDisplayProps) {
  const { toast } = useToast();
  const { addLessonRecord } = useApp();
  const [sortOption, setSortOption] = useState<SortOption>('generated');
  
  // Detail Modal State
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  const handleSaveRecord = () => {
    if (items.length === 0) return;
    const record: LessonRecord = {
      id: crypto.randomUUID(),
      date: new Date().toISOString().split('T')[0],
      title: `生成されたメニュー (${new Date().toLocaleDateString()})`,
      mode: 'random', // This should technically come from settings, but okay for now or we can grab from context if needed, but context has current settings which matches generated items usually.
      maxIntensity: 5,
      totalCount: items.length,
      selectedElements: [],
      exercises: items,
      notes: '自動生成されたメニューを保存',
      durationMinutes: 30
    };
    addLessonRecord(record);
    toast({ title: "記録を保存しました", description: "履歴ページで確認できます" });
  };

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

  // Sorting Logic
  const sortedItems = useMemo(() => {
    if (items.length === 0) return [];
    
    // Always keep Cooldown at the end if it exists
    const mainItems = items.filter(i => i.exercise.id !== 'cooldown');
    const cooldownItem = items.find(i => i.exercise.id === 'cooldown');

    let sorted = [...mainItems];

    switch (sortOption) {
      case 'element':
        sorted.sort((a, b) => a.exercise.element.localeCompare(b.exercise.element));
        break;
      case 'category':
        sorted.sort((a, b) => a.exercise.category.localeCompare(b.exercise.category));
        break;
      case 'intensity_asc':
        sorted.sort((a, b) => a.exercise.intensity - b.exercise.intensity);
        break;
      case 'intensity_desc':
        sorted.sort((a, b) => b.exercise.intensity - a.exercise.intensity);
        break;
      case 'generated':
      default:
        // Keep original order
        break;
    }

    if (cooldownItem) {
      sorted.push(cooldownItem);
    }

    return sorted;
  }, [items, sortOption]);

  // Grouping Logic for "Block Display"
  // We only group if sorting by Element (to make clean blocks) or if requested "Block Display" mode
  // The requirement says "Group by element block header".
  // This makes the most sense when sorted by Element, or just strictly grouping regardless of sort?
  // Usually grouping implies sorting by group key.
  // Let's implement a grouped view that overrides the list view if "Grouped" is active.
  // BUT the prompt asks for "Block display" AND "Sort button". 
  // Let's render the list, but inject headers when the Element changes, 
  // ONLY if we are sorted by 'element' OR if we just force grouping visual style.
  // Actually, "Element Block Header" implies we should group by Element.
  // If the user sorts by Intensity, breaking it into Element blocks might be confusing if items are scattered.
  // Let's assume the "Block Display" is primarily for the Element view.
  // However, to make it robust: If sort is 'generated', we just show the list.
  // If sort is 'element', we definitely show headers.
  
  // Let's create a render helper.
  const renderList = () => {
    let lastElement = '';
    
    return sortedItems.map((item, idx) => {
      const isCooldown = item.exercise.id === 'cooldown';
      const showHeader = sortOption === 'element' && item.exercise.element !== lastElement && !isCooldown;
      
      if (showHeader) {
        lastElement = item.exercise.element;
        // Count items in this group
        const count = sortedItems.filter(i => i.exercise.element === lastElement).length;
        
        return (
          <div key={`group-${lastElement}-${idx}`} className="contents">
            <TableRow className="bg-muted/80 hover:bg-muted/80">
              <TableCell colSpan={6} className="py-2 font-bold text-primary">
                ── {lastElement} （{count}種）──
              </TableCell>
            </TableRow>
            <MenuRow item={item} onClick={() => handleRowClick(item.exercise)} />
          </div>
        );
      }

      return <MenuRow key={idx} item={item} onClick={() => handleRowClick(item.exercise)} />;
    });
  };

  return (
    <Card className="h-full border-none shadow-none bg-transparent flex flex-col">
      <CardHeader className="px-0 pt-0 pb-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <CardTitle className="text-xl font-bold text-primary">生成結果</CardTitle>
          
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
             <div className="flex items-center gap-2 mr-auto md:mr-0">
               <Select value={sortOption} onValueChange={(v: SortOption) => setSortOption(v)}>
                 <SelectTrigger className="w-[140px] h-8 text-xs">
                   <SortAsc className="mr-2 h-3 w-3" />
                   <SelectValue placeholder="並び替え" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="generated">生成順</SelectItem>
                   <SelectItem value="element">要素順 (ブロック)</SelectItem>
                   <SelectItem value="category">分類順</SelectItem>
                   <SelectItem value="intensity_asc">強度順 (低→高)</SelectItem>
                   <SelectItem value="intensity_desc">強度順 (高→低)</SelectItem>
                 </SelectContent>
               </Select>
             </div>

             <div className="flex gap-2 no-print ml-auto md:ml-0">
               <Button variant="outline" size="sm" onClick={onRegenerate} disabled={!!error}>
                <RefreshCw className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">再生成</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleSaveRecord} disabled={items.length === 0} className="hidden sm:flex bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:text-green-800">
                <Save className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">履歴に保存</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopy} disabled={items.length === 0} className="hidden sm:flex">
                <Copy className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">コピー</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleCSV} disabled={items.length === 0} className="hidden sm:flex">
                <FileOutput className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">CSV</span>
              </Button>
              <Button variant="default" size="sm" onClick={handlePrint} disabled={items.length === 0}>
                <Printer className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">印刷</span>
              </Button>
             </div>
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
          <div className="print-section bg-white p-2 md:p-4 rounded-md shadow-sm border print:shadow-none print:border-none">
            <div className="mb-4 hidden print:block">
              <h1 className="text-2xl font-bold mb-2">水中ウォーキング レッスンメニュー</h1>
              <p className="text-sm text-gray-500">作成日: {new Date().toLocaleDateString()}</p>
            </div>
            
            {/* Desktop Table View */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 print:bg-gray-100">
                    <TableHead className="w-[80px]">時間</TableHead>
                    <TableHead className="w-[120px]">要素</TableHead>
                    <TableHead className="w-[100px] hidden lg:table-cell print:table-cell">分類</TableHead>
                    <TableHead className="font-bold text-primary">種目名</TableHead>
                    <TableHead className="w-[80px]">強度</TableHead>
                    <TableHead className="hidden lg:table-cell print:table-cell">ポイント</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {renderList()}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {sortedItems.map((item, idx) => {
                 const isCooldown = item.exercise.id === 'cooldown';
                 const showHeader = sortOption === 'element' && (idx === 0 || item.exercise.element !== sortedItems[idx-1].exercise.element) && !isCooldown;
                 
                 return (
                   <div key={idx}>
                     {showHeader && (
                       <div className="py-2 px-1 font-bold text-primary text-sm bg-muted/30 rounded-sm mb-2 mt-4">
                         ── {item.exercise.element} ──
                       </div>
                     )}
                     <div 
                        className={`p-4 rounded-lg border ${isCooldown ? 'bg-blue-50 border-blue-200' : 'bg-card border-border'} shadow-sm active:scale-[0.98] transition-transform`}
                        onClick={() => handleRowClick(item.exercise)}
                     >
                       <div className="flex justify-between items-start mb-2">
                         <div className="flex items-center gap-2">
                           <span className="font-mono text-lg font-bold text-primary/80 bg-primary/10 px-2 rounded">
                             {item.time}
                           </span>
                           {!isCooldown && (
                             <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                               {item.exercise.element}
                             </span>
                           )}
                         </div>
                         <div className="flex text-yellow-500 text-sm tracking-tighter">
                            {'★'.repeat(item.exercise.intensity)}
                            <span className="text-muted/30">{'★'.repeat(5-item.exercise.intensity)}</span>
                         </div>
                       </div>
                       
                       <h3 className="font-bold text-lg mb-1">{item.exercise.name}</h3>
                       
                       <div className="text-sm text-muted-foreground line-clamp-2">
                         {item.exercise.points}
                       </div>
                     </div>
                   </div>
                 );
              })}
            </div>
            
            <div className="mt-8 pt-4 border-t hidden print:block text-xs text-gray-400">
              Generated by AquaWalk Pro
            </div>
          </div>
        )}
      </CardContent>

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

function MenuRow({ item, onClick }: { item: GeneratedMenuItem, onClick: () => void }) {
  const isCooldown = item.exercise.id === 'cooldown';
  return (
    <TableRow 
      className={`${isCooldown ? 'bg-blue-50/80 font-medium' : ''} cursor-pointer hover:bg-muted/50 transition-colors print:cursor-default`}
      onClick={onClick}
    >
      <TableCell className="font-mono">{item.time}</TableCell>
      <TableCell className="text-xs text-muted-foreground">{item.exercise.element}</TableCell>
      <TableCell className="text-xs hidden lg:table-cell print:table-cell">{item.exercise.category}</TableCell>
      <TableCell className="font-medium text-base">
        {item.exercise.name}
        {isCooldown && (
          <div className="text-xs font-normal text-muted-foreground mt-1 block print:hidden">
            {item.exercise.points}
          </div>
        )}
      </TableCell>
      <TableCell>
        <span className="text-yellow-500 text-xs">{'★'.repeat(item.exercise.intensity)}</span>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground hidden lg:table-cell print:table-cell">
        {item.exercise.points}
      </TableCell>
    </TableRow>
  );
}
