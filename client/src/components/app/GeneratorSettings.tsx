import { useApp } from '@/lib/StoreContext';
import { DEFAULT_ELEMENTS } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, AlertCircle, RefreshCw, Equal, Undo } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useState, useEffect } from 'react';

export function GeneratorSettings() {
  const { settings, setSettings } = useApp();
  const [lastRatio, setLastRatio] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    // Load last ratio from local storage
    const saved = localStorage.getItem('aquawalk-last-ratio');
    if (saved) {
      try {
        setLastRatio(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse last ratio", e);
      }
    }
  }, []);

  const saveRatio = (ratio: Record<string, number>) => {
    localStorage.setItem('aquawalk-last-ratio', JSON.stringify(ratio));
    setLastRatio(ratio);
  };

  const handleElementToggle = (element: string) => {
    setSettings({
      ...settings,
      selectedElements: settings.selectedElements.includes(element)
        ? settings.selectedElements.filter(e => e !== element)
        : [...settings.selectedElements, element]
    });
  };

  const updateBalanceRequirement = (element: string, count: number) => {
    setSettings({
      ...settings,
      balanceRequirements: {
        ...settings.balanceRequirements,
        [element]: count
      }
    });
  };

  const updateRatioRequirement = (element: string, percent: number) => {
    const newRatios = {
      ...settings.ratioRequirements,
      [element]: Math.max(0, Math.min(100, percent))
    };
    setSettings({
      ...settings,
      ratioRequirements: newRatios
    });
    saveRatio(newRatios);
  };

  const equalizeRatios = () => {
    const selectedCount = settings.selectedElements.length;
    if (selectedCount === 0) return;
    
    const perElement = Math.floor(100 / selectedCount);
    const remainder = 100 % selectedCount;
    
    const newRatios = { ...settings.ratioRequirements };
    
    // Reset all to 0 first
    DEFAULT_ELEMENTS.forEach(e => newRatios[e] = 0);
    
    settings.selectedElements.forEach((e, idx) => {
      newRatios[e] = perElement + (idx < remainder ? 1 : 0);
    });
    
    setSettings({ ...settings, ratioRequirements: newRatios });
    saveRatio(newRatios);
  };

  const loadLastRatio = () => {
    if (lastRatio) {
      setSettings({ ...settings, ratioRequirements: lastRatio });
    }
  };

  const totalRatio = Object.entries(settings.ratioRequirements || {})
    .filter(([k]) => settings.selectedElements.includes(k))
    .reduce((sum, [_, v]) => sum + v, 0);

  const addTemplateStep = () => {
    setSettings({
      ...settings,
      templateSteps: [
        ...settings.templateSteps,
        { id: crypto.randomUUID(), element: DEFAULT_ELEMENTS[0] }
      ]
    });
  };

  const removeTemplateStep = (id: string) => {
    setSettings({
      ...settings,
      templateSteps: settings.templateSteps.filter(s => s.id !== id)
    });
  };

  const updateTemplateStep = (id: string, updates: any) => {
    setSettings({
      ...settings,
      templateSteps: settings.templateSteps.map(s => s.id === id ? { ...s, ...updates } : s)
    });
  };

  return (
    <Card className="h-full border-none shadow-none bg-transparent">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="text-xl font-bold text-primary">生成条件設定</CardTitle>
        <CardDescription>メニュー生成のルールを設定します</CardDescription>
      </CardHeader>
      <CardContent className="px-0 space-y-6">
        
        {/* Basic Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>種目数 (Total)</Label>
            <Input 
              type="number" 
              value={settings.totalCount} 
              onChange={(e) => setSettings({...settings, totalCount: parseInt(e.target.value) || 1})}
            />
          </div>
        </div>

        {/* Elements Selection */}
        <div className="space-y-2">
          <Label>使用する要素 (チェックリスト)</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {DEFAULT_ELEMENTS.map(element => (
              <div key={element} className="flex items-center space-x-2">
                <Checkbox 
                  id={`elem-${element}`} 
                  checked={settings.selectedElements.includes(element)}
                  onCheckedChange={() => handleElementToggle(element)}
                />
                <Label htmlFor={`elem-${element}`} className="cursor-pointer font-normal text-sm">
                  {element}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Mode Selection */}
        <div className="space-y-3">
          <Label>生成モード</Label>
          <Tabs 
            value={settings.mode} 
            onValueChange={(v: any) => setSettings({...settings, mode: v})}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="random">ランダム</TabsTrigger>
              <TabsTrigger value="balance">バランス</TabsTrigger>
              <TabsTrigger value="ratio">割合</TabsTrigger>
              <TabsTrigger value="template">テンプレ</TabsTrigger>
            </TabsList>

            <TabsContent value="random" className="mt-4 p-4 border rounded-md bg-muted/20">
              <p className="text-sm text-muted-foreground">
                選択された要素の中から、ランダムに種目を選出します。
              </p>
            </TabsContent>

            <TabsContent value="balance" className="mt-4 p-4 border rounded-md bg-muted/20 space-y-4">
              <p className="text-sm text-muted-foreground mb-4">
                各要素の最低数を指定し、残りをランダムで埋めます。
                <br/>
                <span className="text-xs text-destructive">※チェックされていない要素の最低数は無視されます。</span>
              </p>
              {DEFAULT_ELEMENTS.map(element => {
                const isSelected = settings.selectedElements.includes(element);
                const count = settings.balanceRequirements[element] || 0;
                
                return (
                  <div key={element} className={`flex items-center justify-between ${!isSelected ? 'opacity-50 hidden' : ''}`}>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm">{element}</Label>
                      {!isSelected && count > 0 && (
                        <AlertCircle className="h-3 w-3 text-destructive" />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">最低</span>
                      <Input 
                        type="number" 
                        className="w-16 h-8 text-right" 
                        min={0}
                        value={count}
                        onChange={(e) => updateBalanceRequirement(element, parseInt(e.target.value) || 0)}
                        disabled={!isSelected}
                      />
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="ratio" className="mt-4 p-4 border rounded-md bg-muted/20 space-y-4">
              <div className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  要素ごとの割合(%)を指定して生成します。<br/>
                  <span className="text-xs">合計: <span className={`font-bold ${totalRatio !== 100 ? 'text-yellow-600' : 'text-green-600'}`}>{totalRatio}%</span> (自動補正されます)</span>
                </p>
                <div className="flex gap-2 mb-2">
                  <Button size="sm" variant="outline" onClick={equalizeRatios} className="flex-1">
                    <Equal className="h-3 w-3 mr-1" /> 均等
                  </Button>
                  {lastRatio && (
                    <Button size="sm" variant="outline" onClick={loadLastRatio} className="flex-1">
                      <Undo className="h-3 w-3 mr-1" /> 前回
                    </Button>
                  )}
                </div>
              </div>

              {DEFAULT_ELEMENTS.map(element => {
                const isSelected = settings.selectedElements.includes(element);
                const ratio = settings.ratioRequirements?.[element] || 0;
                
                if (!isSelected) return null;

                return (
                  <div key={element} className="flex items-center justify-between">
                    <Label className="text-sm flex-1">{element}</Label>
                    <div className="flex items-center gap-2 w-32">
                      <Input 
                        type="number" 
                        className="h-8 text-right pr-1" 
                        min={0}
                        max={100}
                        value={ratio}
                        onChange={(e) => updateRatioRequirement(element, parseInt(e.target.value) || 0)}
                      />
                      <span className="text-sm text-muted-foreground w-4">%</span>
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="template" className="mt-4 p-4 border rounded-md bg-muted/20 space-y-4">
               <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-muted-foreground">
                  指定した順序で種目を構成します。
                </p>
                <Button size="sm" variant="outline" onClick={addTemplateStep}>
                  <Plus className="h-4 w-4 mr-1" /> 追加
                </Button>
               </div>
               
               <ScrollArea className="h-[200px] w-full rounded-md border p-2 bg-background">
                 {settings.templateSteps.map((step, index) => {
                   const isSelected = settings.selectedElements.includes(step.element);
                   return (
                    <div key={step.id} className="flex items-center gap-2 mb-2 p-2 border rounded-sm bg-card">
                      <span className="text-xs font-mono text-muted-foreground w-6">{index + 1}.</span>
                      <div className="flex-1 flex flex-col">
                        <select 
                            className={`text-sm border rounded px-2 py-1 ${!isSelected ? 'border-destructive text-destructive' : ''}`}
                            value={step.element}
                            onChange={(e) => updateTemplateStep(step.id, { element: e.target.value })}
                        >
                          {DEFAULT_ELEMENTS.map(elm => (
                            <option key={elm} value={elm}>{elm}</option>
                          ))}
                        </select>
                        {!isSelected && (
                          <span className="text-[10px] text-destructive mt-1">未選択の要素です</span>
                        )}
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeTemplateStep(step.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                   );
                 })}
                 {settings.templateSteps.length === 0 && (
                   <div className="text-center py-8 text-sm text-muted-foreground">
                     ステップを追加してください
                   </div>
                 )}
               </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>

      </CardContent>
    </Card>
  );
}
