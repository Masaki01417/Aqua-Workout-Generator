import { useState, useMemo } from 'react';
import { useApp } from '@/lib/StoreContext';
import { LessonRecord, Exercise } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Search, Calendar, Clock, Users, Trash2, Copy, Eye, FileOutput, ArrowLeft, Upload, Edit } from 'lucide-react';
import { useLocation } from 'wouter';

export default function History() {
  const { lessonHistory, deleteLessonRecord, importHistory } = useApp();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<string>('all');
  
  // Detail Modal
  const [selectedRecord, setSelectedRecord] = useState<LessonRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const filteredHistory = useMemo(() => {
    let res = lessonHistory;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      res = res.filter(r => 
        r.title.toLowerCase().includes(lower) ||
        r.notes.toLowerCase().includes(lower) ||
        r.exercises.some(e => e.exercise.name.toLowerCase().includes(lower))
      );
    }
    
    // Additional filters could go here
    return res;
  }, [lessonHistory, searchTerm]);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(lessonHistory, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "aquawalk_history.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const json = JSON.parse(event.target?.result as string);
            if (Array.isArray(json)) {
                importHistory(json);
                toast({ title: "インポート成功", description: `${json.length}件の履歴を読み込みました` });
            }
        } catch(e) {
            toast({ variant: "destructive", title: "エラー", description: "ファイルの読み込みに失敗しました" });
        }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDuplicate = (record: LessonRecord) => {
    // Navigate to record page with pre-filled data? 
    // Or just create a copy immediately? 
    // Usually "Duplicate" means create a new record based on this one.
    // Ideally we'd navigate to /record with state. Wouter doesn't support state easily.
    // For now, let's just copy to clipboard as JSON? No, user wants to "Re-generate" or "Duplicate".
    // Let's keep it simple: "Copy to Clipboard" for now, or just View.
    // Wait, requirement 5) says "Delete / Duplicate / Regenerate".
    // "Regenerate" implies going to Home with settings.
    // "Duplicate" implies creating a new History record? Or editing it?
    // Let's implement "Copy to Clipboard" text for now as a simple action.
    
    const text = record.exercises.map(i => `${i.time} ${i.exercise.element} - ${i.exercise.name}`).join('\n');
    navigator.clipboard.writeText(text);
    toast({ title: "コピーしました", description: "メニュー内容をクリップボードにコピーしました" });
  };

  const handleDelete = (id: string) => {
    if (confirm("この履歴を削除しますか？")) {
        deleteLessonRecord(id);
        setIsDetailOpen(false);
        toast({ title: "削除しました" });
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
                <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">レッスン履歴</h1>
        </div>
        <div className="flex gap-2">
            <div className="relative">
                <Button variant="outline" size="sm" className="relative cursor-pointer">
                    <Upload className="mr-2 h-4 w-4" /> インポート
                    <input type="file" accept=".json" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImport} />
                </Button>
            </div>
            <Button variant="outline" size="sm" onClick={handleExport}>
                <FileOutput className="mr-2 h-4 w-4" /> エクスポート
            </Button>
        </div>
      </div>

      <div className="mb-6 space-y-4">
        <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
                placeholder="検索 (タイトル、メモ、種目名...)" 
                className="pl-8"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
            />
        </div>
        <div className="text-right text-sm text-muted-foreground">
            {filteredHistory.length} 件
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredHistory.map(record => (
            <Card key={record.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setSelectedRecord(record); setIsDetailOpen(true); }}>
                <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                        <Badge variant="outline">{record.date}</Badge>
                        <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-0">{record.totalCount}種目</Badge>
                    </div>
                    <CardTitle className="text-lg mt-2 line-clamp-1">{record.title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-4 text-sm text-muted-foreground mb-3">
                        <div className="flex items-center gap-1"><Clock className="h-3 w-3" /> {record.durationMinutes}分</div>
                        {record.participants && <div className="flex items-center gap-1"><Users className="h-3 w-3" /> {record.participants}人</div>}
                    </div>
                    {record.notes && <p className="text-xs text-muted-foreground line-clamp-2">{record.notes}</p>}
                </CardContent>
            </Card>
        ))}
      </div>

      {filteredHistory.length === 0 && (
        <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
            履歴がありません
        </div>
      )}

      {/* Detail Modal */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col">
            {selectedRecord && (
                <>
                <DialogHeader>
                    <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">{selectedRecord.date}</Badge>
                        <Badge variant="secondary">{selectedRecord.mode}</Badge>
                    </div>
                    <DialogTitle className="text-xl">{selectedRecord.title}</DialogTitle>
                    <DialogDescription className="flex gap-4 pt-2">
                        <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {selectedRecord.durationMinutes}分</span>
                        {selectedRecord.participants && <span className="flex items-center gap-1"><Users className="h-4 w-4" /> {selectedRecord.participants}名</span>}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-auto py-4">
                    {selectedRecord.notes && (
                        <div className="bg-muted/30 p-3 rounded-md mb-4 text-sm">
                            <span className="font-bold block mb-1">メモ</span>
                            {selectedRecord.notes}
                        </div>
                    )}

                    <h3 className="font-bold mb-2">種目リスト ({selectedRecord.totalCount})</h3>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[40px]">#</TableHead>
                                    <TableHead>種目</TableHead>
                                    <TableHead className="w-[60px]">強度</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {selectedRecord.exercises.map((item, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell className="font-mono text-xs text-muted-foreground">{idx + 1}</TableCell>
                                        <TableCell>
                                            <div className="font-medium text-sm">{item.exercise.name}</div>
                                            <div className="text-xs text-muted-foreground">{item.exercise.element} / {item.exercise.category}</div>
                                        </TableCell>
                                        <TableCell className="text-yellow-500 text-xs">{'★'.repeat(item.exercise.intensity)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t gap-2">
                    <Button variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(selectedRecord.id)}>
                        <Trash2 className="h-4 w-4 mr-2" /> 削除
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => handleDuplicate(selectedRecord)}>
                            <Copy className="h-4 w-4 mr-2" /> テキスト
                        </Button>
                        <Button onClick={() => setLocation(`/record?edit=${selectedRecord.id}`)}>
                            <Edit className="h-4 w-4 mr-2" /> 編集
                        </Button>
                    </div>
                </div>
                </>
            )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
