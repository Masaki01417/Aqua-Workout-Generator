import { useState, useMemo } from 'react';
import { useApp } from '@/lib/StoreContext';
import { GeneratedMenuItem, Exercise, LessonRecord } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Copy, FileOutput, RefreshCw, SortAsc, LayoutList, GripVertical, Save, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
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

type SortOption = 'main' | 'sub';

export function MenuDisplay({ items, onRegenerate, error }: MenuDisplayProps) {
  const { toast } = useToast();
  const { addLessonRecord } = useApp();
  const [sortOption, setSortOption] = useState<SortOption>('main');
  
  // Expanded items state for inline details
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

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
    const text = items.map(i => `${i.time} ${i.exercise.element} - ${i.exercise.name}`).join('\n');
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
    // Deprecated modal opening in favor of inline expansion
    // kept for reference if needed, but UI now uses expansion
  };

  // Grouping Logic
  const groupedItems = useMemo(() => {
    if (items.length === 0) return [];

    // Separate Cooldown
    const mainItems = items.filter(i => i.exercise.id !== 'cooldown');
    const cooldownItem = items.find(i => i.exercise.id === 'cooldown');

    // 1. Group by Main Element (preserving generation order)
    // We iterate and create new groups when element changes
    const groups: { element: string; items: GeneratedMenuItem[] }[] = [];
    
    if (mainItems.length > 0) {
        let currentGroup = { element: mainItems[0].exercise.element, items: [mainItems[0]] };
        
        for (let i = 1; i < mainItems.length; i++) {
            const item = mainItems[i];
            if (item.exercise.element === currentGroup.element) {
                currentGroup.items.push(item);
            } else {
                groups.push(currentGroup);
                currentGroup = { element: item.exercise.element, items: [item] };
            }
        }
        groups.push(currentGroup);
    }

    // 2. If 'sub' sort, sort INSIDE the groups by category
    if (sortOption === 'sub') {
        groups.forEach(group => {
            // Sort logic: Category defined -> Category undefined/empty
            // Actually requirement says: Group by Sub.
            // We don't just sort, we might need a nested structure for rendering.
            // But for simple sorting:
            group.items.sort((a, b) => {
                const catA = a.exercise.category || '';
                const catB = b.exercise.category || '';
                if (catA === catB) return 0;
                if (!catA) return 1; // Empty at end
                if (!catB) return -1;
                return catA.localeCompare(catB);
            });
        });
    }

    if (cooldownItem) {
        // Append cooldown as its own group or just at the end
        groups.push({ element: 'クールダウン', items: [cooldownItem] });
    }

    return groups;
  }, [items, sortOption]);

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
                   <SelectItem value="main">メイン順</SelectItem>
                   <SelectItem value="sub">サブ順</SelectItem>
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
              <h1 className="text-2xl font-bold mb-2">水中運動 レッスンメニュー</h1>
              <p className="text-sm text-gray-500">作成日: {new Date().toLocaleDateString()}</p>
            </div>
            
            {/* Block Layout View */}
            <div className="space-y-6">
               {groupedItems.map((group, groupIdx) => {
                 // Calculate unique sub categories for Sub Sort display
                 const subGroups: Record<string, GeneratedMenuItem[]> = {};
                 const noSubItems: GeneratedMenuItem[] = [];
                 
                 if (sortOption === 'sub') {
                    group.items.forEach(item => {
                        if (item.exercise.category) {
                            if (!subGroups[item.exercise.category]) subGroups[item.exercise.category] = [];
                            subGroups[item.exercise.category].push(item);
                        } else {
                            noSubItems.push(item);
                        }
                    });
                 }

                 return (
                   <div key={groupIdx} className="border-l-4 border-primary/50 pl-4">
                     {/* Main Block Header */}
                     <h3 className="font-bold text-lg text-primary mb-2 flex items-center">
                       {group.element} <span className="ml-2 text-sm text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">({group.items.length})</span>
                     </h3>

                     {/* Content */}
                     <div className="space-y-3">
                       {sortOption === 'main' ? (
                          // Main Sort: Simple List
                          group.items.map((item, idx) => (
                            <ExpandableMenuRow 
                                key={item.exercise.id + idx} 
                                item={item} 
                                index={idx + 1} // Index within block? or global? Usually block index is fine
                                expanded={!!expandedItems[item.exercise.id + idx]}
                                onToggle={() => toggleExpand(item.exercise.id + idx)}
                            />
                          ))
                       ) : (
                          // Sub Sort: Grouped by Sub
                          <>
                             {Object.entries(subGroups).map(([subName, subItems]) => (
                               <div key={subName} className="mb-3">
                                 {/* Sub Header */}
                                 {/* Requirement: "If only 1 item, header optional". Let's show it for clarity if consistent. */}
                                 <h4 className="font-medium text-sm text-foreground/80 mb-1 ml-1 flex items-center">
                                   <span className="w-1.5 h-1.5 bg-secondary rounded-full mr-2"></span>
                                   {subName} <span className="text-xs text-muted-foreground ml-1">({subItems.length})</span>
                                 </h4>
                                 <div className="pl-2 space-y-2 border-l border-dashed border-gray-200 ml-1.5">
                                   {subItems.map((item, idx) => (
                                      <ExpandableMenuRow 
                                          key={item.exercise.id + idx} 
                                          item={item} 
                                          index={idx + 1} // Maybe global index is confusing here, local index is better
                                          expanded={!!expandedItems[item.exercise.id + idx]}
                                          onToggle={() => toggleExpand(item.exercise.id + idx)}
                                      />
                                   ))}
                                 </div>
                               </div>
                             ))}
                             
                             {/* Items with no sub category */}
                             {noSubItems.length > 0 && (
                                <div className="mb-3">
                                   {Object.keys(subGroups).length > 0 && (
                                     <h4 className="font-medium text-sm text-muted-foreground mb-1 ml-1">その他</h4>
                                   )}
                                   <div className={`space-y-2 ${Object.keys(subGroups).length > 0 ? 'pl-2 border-l border-dashed border-gray-200 ml-1.5' : ''}`}>
                                     {noSubItems.map((item, idx) => (
                                        <ExpandableMenuRow 
                                            key={item.exercise.id + idx} 
                                            item={item} 
                                            index={idx + 1}
                                            expanded={!!expandedItems[item.exercise.id + idx]}
                                            onToggle={() => toggleExpand(item.exercise.id + idx)}
                                        />
                                     ))}
                                   </div>
                                </div>
                             )}
                          </>
                       )}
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

      {/* Detail Dialog removed, logic replaced by ExpandableMenuRow */}
    </Card>
  );
}

function ExpandableMenuRow({ item, index, expanded, onToggle }: { item: GeneratedMenuItem, index: number, expanded: boolean, onToggle: () => void }) {
  const isCooldown = item.exercise.id === 'cooldown';
  
  return (
    <div className={`rounded-lg border ${isCooldown ? 'bg-blue-50/50 border-blue-100' : 'bg-card border-border'} overflow-hidden`}>
      {/* Header Row (Always visible) */}
      <div 
        className="flex items-center p-3 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={onToggle}
      >
         {/* Number/Time */}
         <div className="flex flex-col items-center justify-center mr-3 min-w-[3rem]">
           <span className="font-mono text-xs text-muted-foreground">{item.time}</span>
           {!isCooldown && <span className="text-xs font-bold text-muted-foreground/50">#{index}</span>}
         </div>

         {/* Content */}
         <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
               <h4 className="font-bold text-base truncate">{item.exercise.name}</h4>
            </div>
            {/* Sub Category Badge (Small) */}
            <div className="flex gap-2 text-xs text-muted-foreground">
               {item.exercise.category && (
                 <span className="bg-muted px-1.5 rounded text-[10px]">{item.exercise.category}</span>
               )}
               {/* Show intensity stars if space allows or desired */}
            </div>
         </div>

         {/* Expand Icon */}
         <div className="ml-2 text-muted-foreground">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
         </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="px-4 pb-4 pt-0 text-sm animate-in slide-in-from-top-1 duration-200">
           <div className="pt-2 border-t border-dashed space-y-2">
             <div className="grid grid-cols-[auto_1fr] gap-2">
               <span className="font-bold text-primary text-xs w-12 pt-0.5">ポイント</span>
               <p className="text-foreground/90">{item.exercise.points || 'なし'}</p>
             </div>
             
             {item.exercise.description && (
               <div className="grid grid-cols-[auto_1fr] gap-2">
                  <span className="font-bold text-muted-foreground text-xs w-12 pt-0.5">説明</span>
                  <p className="text-muted-foreground">{item.exercise.description}</p>
               </div>
             )}

             {item.exercise.method && (
               <div className="mt-2 bg-muted/20 p-2 rounded text-xs">
                 <span className="font-bold block mb-1">やり方</span>
                 <p className="whitespace-pre-wrap leading-relaxed">{item.exercise.method}</p>
               </div>
             )}
           </div>
        </div>
      )}
    </div>
  );
}
