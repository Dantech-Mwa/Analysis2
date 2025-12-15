import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SqlEditor } from "@/components/sql-editor";
import { QueryResults } from "@/components/query-results";
import { FileUpload } from "@/components/file-upload";
import { DatasetSelector } from "@/components/dataset-selector";
import { SchemaViewer } from "@/components/schema-viewer";
import { ShareDialog } from "@/components/share-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type {
  Dataset,
  Query,
  Visualization,
  ExecuteQueryResponse,
} from "@shared/schema";

interface DashboardProps {
  onQueryHistoryUpdate: () => void;
  selectedQuery: Query | null;
}

export function Dashboard({ onQueryHistoryUpdate, selectedQuery }: DashboardProps) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [sqlValue, setSqlValue] = useState(selectedQuery?.sql || "");
  const [naturalLanguage, setNaturalLanguage] = useState(selectedQuery?.naturalLanguage || "");
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [queryResults, setQueryResults] = useState<ExecuteQueryResponse | null>(null);
  const [visualization, setVisualization] = useState<Visualization | null>(null);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  // Fetch datasets
  const { data: datasets = [] } = useQuery<Dataset[]>({
    queryKey: ["/api/datasets"],
  });

  // Set first dataset as selected when loaded
  if (datasets.length > 0 && !selectedDataset) {
    setSelectedDataset(datasets[0]);
  }

  // Translate mutation
  const translateMutation = useMutation({
    mutationFn: async (question: string) => {
      if (!selectedDataset) throw new Error("No dataset selected");
      const response = await apiRequest("POST", "/api/queries/translate", {
        question,
        datasetId: selectedDataset.id,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSqlValue(data.sql);
      toast({
        title: "Query translated",
        description: "Your question has been converted to SQL.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Translation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Execute query mutation
  const executeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDataset) throw new Error("No dataset selected");
      const response = await apiRequest("POST", "/api/queries/execute", {
        sql: sqlValue,
        datasetId: selectedDataset.id,
        naturalLanguage: naturalLanguage || undefined,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setQueryResults(data.results);
      setVisualization(data.visualization);
      onQueryHistoryUpdate();
      toast({
        title: "Query executed",
        description: `Returned ${data.results.rowCount} rows in ${data.results.executionTimeMs}ms`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Query failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Save query mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDataset) throw new Error("No dataset selected");
      const response = await apiRequest("POST", "/api/queries/save", {
        sql: sqlValue,
        datasetId: selectedDataset.id,
        naturalLanguage: naturalLanguage || undefined,
        name: naturalLanguage || sqlValue.substring(0, 50),
      });
      return response.json();
    },
    onSuccess: () => {
      onQueryHistoryUpdate();
      toast({
        title: "Query saved",
        description: "Your query has been saved to your library.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Save failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create share link mutation
  const shareMutation = useMutation({
    mutationFn: async () => {
      if (!visualization) throw new Error("No visualization to share");
      const response = await apiRequest("POST", "/api/shares", {
        visualizationId: visualization.id,
        isPublic: true,
      });
      return response.json();
    },
    onSuccess: (data) => {
      const url = `${window.location.origin}/shared/${data.shareToken}`;
      setShareUrl(url);
    },
    onError: (error: Error) => {
      toast({
        title: "Share failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete dataset mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/datasets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/datasets"] });
      setSelectedDataset(null);
      setQueryResults(null);
      toast({
        title: "Dataset deleted",
        description: "The dataset has been removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUploadComplete = useCallback((dataset: Dataset) => {
    queryClient.invalidateQueries({ queryKey: ["/api/datasets"] });
    setSelectedDataset(dataset);
    toast({
      title: "Dataset uploaded",
      description: `${dataset.name} is ready for analysis with ${dataset.rowCount} rows.`,
    });
  }, [toast]);

  const handleVisualizationChange = (viz: Partial<Visualization>) => {
    if (visualization) {
      setVisualization({ ...visualization, ...viz });
    }
  };

  const handleShare = () => {
    setShareUrl(null);
    setShareDialogOpen(true);
  };

  // Handle selected query from sidebar
  if (selectedQuery && sqlValue !== selectedQuery.sql) {
    setSqlValue(selectedQuery.sql);
    setNaturalLanguage(selectedQuery.naturalLanguage || "");
  }

  return (
    <div className="h-full flex flex-col p-6 gap-6 overflow-auto">
      {/* Top Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <DatasetSelector
          datasets={datasets}
          selectedDataset={selectedDataset}
          onSelect={setSelectedDataset}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      </div>

      {/* Main Content Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Upload & Schema */}
        <div className="flex flex-col gap-6">
          <FileUpload
            onUploadComplete={handleUploadComplete}
            isUploading={isUploading}
            setIsUploading={setIsUploading}
          />
          <SchemaViewer dataset={selectedDataset} />
        </div>

        {/* Middle Column - SQL Editor */}
        <div className="lg:col-span-1 min-h-[400px]">
          <SqlEditor
            value={sqlValue}
            onChange={setSqlValue}
            onExecute={() => executeMutation.mutate()}
            onTranslate={(q) => translateMutation.mutate(q)}
            onSave={() => saveMutation.mutate()}
            isExecuting={executeMutation.isPending}
            isTranslating={translateMutation.isPending}
            naturalLanguage={naturalLanguage}
            onNaturalLanguageChange={setNaturalLanguage}
          />
        </div>

        {/* Right Column - Results */}
        <div className="lg:col-span-1 min-h-[400px]">
          <QueryResults
            results={queryResults}
            visualization={visualization}
            onVisualizationChange={handleVisualizationChange}
            isLoading={executeMutation.isPending}
          />
        </div>
      </div>

      {/* Share Dialog */}
      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        shareUrl={shareUrl}
        onCreateShare={() => shareMutation.mutateAsync()}
        isCreating={shareMutation.isPending}
      />
    </div>
  );
}
