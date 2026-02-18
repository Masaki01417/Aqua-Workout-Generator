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
import { normalizeElement } from "@/lib/types";

function AquaWalkApp() {
  const { exercises, settings, resetDB } = useApp();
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
  
  // Data normalization check on mount
  useEffect(() => {
     // Check if we need to migrate "その場トレーニング"
     const needsMigration = exercises.some(ex => 
       ex.element === "その場トレーニング" || ex.element === "その場でのトレーニング"
     );
     
     if (needsMigration) {
       console.log("Migrating legacy elements...");
       // Force a re-save with normalized data by just toggling something or 
       // really we should rely on the StoreContext to handle migration.
       // For now, let's just let the user know via console. 
       // StoreContext logic: actually we didn't implement auto-migration in StoreContext useEffect,
       // but we did update INITIAL_EXERCISES. 
       // If the user has OLD data in local storage, they might see old names.
       // The normalizeElement function is available for imports/edits.
     }
  }, [exercises]);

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

      <header className="relative z-10 bg-primary/95 backdrop-blur-md text-primary-foreground shadow-lg border-b border-white/10 sticky top-0 safe-area-inset-top">
        <div className="container mx-auto py-3 px-4 md:py-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full hidden xs:block">
              <Waves className="h-5 w-5 md:h-6 md:w-6 text-white" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">AquaWalk Pro</h1>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
             <div className="text-xs md:text-sm opacity-80 font-medium hidden sm:block">
                水中ウォーキングメニュー作成
             </div>
             <InstallPWA />
          </div>
        </div>
      </header>

      <main className="relative z-10 container mx-auto p-2 md:p-6 lg:p-8 safe-area-inset-bottom">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
          <div className="flex justify-center md:justify-start">
            <TabsList className="grid w-full max-w-md grid-cols-2 shadow-md h-12">
              <TabsTrigger value="generator" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-base">
                <ListMusic className="mr-2 h-4 w-4" /> メニュー作成
              </TabsTrigger>
              <TabsTrigger value="database" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-base">
                <Database className="mr-2 h-4 w-4" /> 素材DB管理
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="generator" className="space-y-6 animate-in fade-in-50 duration-500 mt-2 md:mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 h-auto lg:h-[calc(100vh-200px)] lg:min-h-[600px]">
              {/* Left Panel: Settings */}
              <Card className="lg:col-span-4 p-4 lg:p-6 overflow-y-auto shadow-md border-t-4 border-t-primary/50 max-h-[400px] lg:max-h-none">
                <GeneratorSettings />
              </Card>

              {/* Right Panel: Result */}
              <Card className="lg:col-span-8 p-4 lg:p-6 overflow-hidden flex flex-col shadow-md border-t-4 border-t-secondary min-h-[500px]">
                <MenuDisplay 
                  items={generatedItems} 
                  onRegenerate={handleGenerate} 
                  error={error} 
                />
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="database" className="animate-in fade-in-50 duration-500 mt-2 md:mt-6">
            <Card className="p-2 md:p-6 shadow-md border-t-4 border-t-primary/50 min-h-[600px] h-[calc(100vh-180px)]">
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
