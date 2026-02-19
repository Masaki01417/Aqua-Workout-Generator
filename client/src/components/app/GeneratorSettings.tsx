import { useApp } from '@/lib/StoreContext';
import { DEFAULT_ELEMENTS, LESSON_TYPES, LessonType } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function GeneratorSettings() {
  const { settings, setSettings } = useApp();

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

        {/* Lesson Type Selection */}
        <div className="space-y-2">
            <Label>レッスン種別</Label>
            <Select 
                value={settings.lessonType || '通常'} 
                onValueChange={(v: LessonType) => setSettings({...settings, lessonType: v})}
            >
                <SelectTrigger className="w-full">
                    <SelectValue placeholder="種別を選択" />
                </SelectTrigger>
                <SelectContent>
                    {LESSON_TYPES.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
        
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
          <div className="space-y-2">
             <Label>構成パターン</Label>
             <Tabs 
               value={settings.configurationMode || 'standard'} 
               onValueChange={(v: any) => setSettings({...settings, configurationMode: v})}
               className="w-full"
             >
               <TabsList className="grid w-full grid-cols-2">
                 <TabsTrigger value="standard">王道 (デフォルト)</TabsTrigger>
                 <TabsTrigger value="mountain">山型</TabsTrigger>
               </TabsList>
             </Tabs>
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
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="random">ランダム</TabsTrigger>
              <TabsTrigger value="balance">バランス</TabsTrigger>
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
                          inputMode="numeric"
                          className="w-16 h-8 text-right" 
                          min={0}
                          value={count === 0 ? '' : count}
                          placeholder="0"
                          onChange={(e) => {
                            const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                            if (!isNaN(val)) updateBalanceRequirement(element, val);
                          }}
                          disabled={!isSelected}
                        />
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
