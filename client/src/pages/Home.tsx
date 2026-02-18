import { useState, useEffect } from "react";
import { AppProvider, useApp } from "@/lib/StoreContext";
import { ExerciseManager } from "@/components/app/ExerciseManager";
import { GeneratorSettings } from "@/components/app/GeneratorSettings";
import { MenuDisplay } from "@/components/app/MenuDisplay";
import { InstallPWA } from "@/components/pwa/InstallPWA";
import { generateMenu } from "@/lib/generator";
import { GeneratedMenuItem } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import waterBg from "@/assets/images/water-bg.png";
import { Waves, Database, ListMusic } from "lucide-react";

function AquaWalkApp() {
  const { exercises, settings } = useApp();
  const [generatedItems, setGeneratedItems] = useState<GeneratedMenuItem[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState("generator");

  const handleGenerate = () => {
    const result = generateMenu(exercises, settings);
    if (result.success) {
      setGeneratedItems(result.items);
      setError(undefined);
    } else {
      setGeneratedItems([]);
      setError(result.error);
    }
  };

  // Initial generation on load if DB is ready
  useEffect(() => {
    if (exercises.length > 0 && generatedItems.length === 0) {
      handleGenerate();
    }
  }, [exercises.length]);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Image Overlay */}
      <div 
        className="absolute inset-0 z-0 opacity-10 pointer-events-none" 
        style={{ 
          backgroundImage: `url(${waterBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />

      <header className="relative z-10 bg-primary/95 backdrop-blur-md text-primary-foreground shadow-lg border-b border-white/10">
        <div className="container mx-auto py-4 px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
              <Waves className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">AquaWalk Pro</h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-sm opacity-80 font-medium hidden md:block">
                水中ウォーキングメニュー作成
             </div>
             <InstallPWA />
          </div>
        </div>
      </header>

      <main className="relative z-10 container mx-auto p-4 md:p-6 lg:p-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex justify-center md:justify-start">
            <TabsList className="grid w-full max-w-md grid-cols-2 shadow-md">
              <TabsTrigger value="generator" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <ListMusic className="mr-2 h-4 w-4" /> メニュー作成
              </TabsTrigger>
              <TabsTrigger value="database" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Database className="mr-2 h-4 w-4" /> 素材DB管理
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="generator" className="space-y-6 animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-200px)] min-h-[600px]">
              {/* Left Panel: Settings */}
              <Card className="lg:col-span-4 p-4 lg:p-6 overflow-y-auto shadow-md border-t-4 border-t-primary/50">
                <GeneratorSettings />
              </Card>

              {/* Right Panel: Result */}
              <Card className="lg:col-span-8 p-4 lg:p-6 overflow-hidden flex flex-col shadow-md border-t-4 border-t-secondary">
                <MenuDisplay 
                  items={generatedItems} 
                  onRegenerate={handleGenerate} 
                  error={error} 
                />
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="database" className="animate-in fade-in-50 duration-500">
            <Card className="p-6 shadow-md border-t-4 border-t-primary/50 min-h-[600px]">
              <ExerciseManager />
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <AppProvider>
      <AquaWalkApp />
    </AppProvider>
  );
}
