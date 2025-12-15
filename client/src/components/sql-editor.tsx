import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { sql } from "@codemirror/lang-sql";
import { githubLight, githubDark } from "@uiw/codemirror-theme-github";
import { Play, Sparkles, Save, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "@/lib/theme-provider";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute: () => void;
  onTranslate: (question: string) => void;
  onSave: () => void;
  isExecuting: boolean;
  isTranslating: boolean;
  naturalLanguage: string;
  onNaturalLanguageChange: (value: string) => void;
}

export function SqlEditor({
  value,
  onChange,
  onExecute,
  onTranslate,
  onSave,
  isExecuting,
  isTranslating,
  naturalLanguage,
  onNaturalLanguageChange,
}: SqlEditorProps) {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<string>("sql");

  const handleTranslate = () => {
    if (naturalLanguage.trim()) {
      onTranslate(naturalLanguage);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onExecute();
    }
  };

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-2 flex-shrink-0">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-base font-medium">Query Editor</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onSave}
              disabled={!value.trim()}
              data-testid="button-save-query"
            >
              <Save className="h-4 w-4 mr-1" />
              Save
            </Button>
            <Button
              onClick={onExecute}
              disabled={!value.trim() || isExecuting}
              data-testid="button-run-query"
            >
              {isExecuting ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Play className="h-4 w-4 mr-1" />
              )}
              Run Query
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col min-h-0 pb-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="sql" data-testid="tab-sql-editor">SQL Editor</TabsTrigger>
            <TabsTrigger value="natural" data-testid="tab-natural-language">
              <Sparkles className="h-3 w-3 mr-1" />
              Ask AI
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sql" className="flex-1 min-h-0 mt-0" onKeyDown={handleKeyDown}>
            <div className="h-full min-h-[200px] border rounded-md overflow-hidden">
              <CodeMirror
                value={value}
                onChange={onChange}
                extensions={[sql()]}
                theme={theme === "dark" ? githubDark : githubLight}
                height="100%"
                minHeight="200px"
                placeholder="SELECT * FROM data LIMIT 10"
                className="h-full text-sm"
                data-testid="editor-sql"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Press <kbd className="px-1 py-0.5 rounded bg-muted text-xs">Ctrl</kbd> + <kbd className="px-1 py-0.5 rounded bg-muted text-xs">Enter</kbd> to run query
            </p>
          </TabsContent>

          <TabsContent value="natural" className="flex-1 min-h-0 mt-0 flex flex-col gap-4">
            <div className="flex flex-col gap-2 flex-1">
              <Textarea
                value={naturalLanguage}
                onChange={(e) => onNaturalLanguageChange(e.target.value)}
                placeholder="Ask a question about your data, e.g., 'Show me the top 10 customers by revenue' or 'What is the average order value per month?'"
                className="min-h-[120px] resize-none text-sm flex-1"
                data-testid="textarea-natural-language"
              />
              <Button
                onClick={handleTranslate}
                disabled={!naturalLanguage.trim() || isTranslating}
                className="self-start"
                data-testid="button-translate-query"
              >
                {isTranslating ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-1" />
                )}
                Translate to SQL
              </Button>
            </div>

            {value && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Generated SQL</p>
                  <div className="border rounded-md overflow-hidden">
                    <CodeMirror
                      value={value}
                      onChange={onChange}
                      extensions={[sql()]}
                      theme={theme === "dark" ? githubDark : githubLight}
                      minHeight="100px"
                      placeholder="Generated SQL will appear here..."
                      className="text-sm"
                      data-testid="editor-generated-sql"
                    />
                  </div>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
