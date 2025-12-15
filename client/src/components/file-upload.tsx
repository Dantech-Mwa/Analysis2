import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSpreadsheet, FileJson, X, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Dataset } from "@shared/schema";

interface FileUploadProps {
  onUploadComplete: (dataset: Dataset) => void;
  isUploading: boolean;
  setIsUploading: (val: boolean) => void;
}

export function FileUpload({ onUploadComplete, isUploading, setIsUploading }: FileUploadProps) {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setSelectedFile(file);
      setError(null);
      setIsUploading(true);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append("file", file);

      try {
        setUploadProgress(30);

        const response = await fetch("/api/datasets/upload", {
          method: "POST",
          body: formData,
        });

        setUploadProgress(70);

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Upload failed");
        }

        const dataset = await response.json();
        setUploadProgress(100);

        setTimeout(() => {
          onUploadComplete(dataset);
          setSelectedFile(null);
          setUploadProgress(0);
        }, 500);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
        setSelectedFile(null);
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadComplete, setIsUploading]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/json": [".json"],
    },
    maxFiles: 1,
    disabled: isUploading,
  });

  const clearSelection = () => {
    setSelectedFile(null);
    setError(null);
  };

  const getFileIcon = (fileName: string) => {
    if (fileName.endsWith(".csv")) {
      return <FileSpreadsheet className="h-8 w-8 text-chart-2" />;
    }
    return <FileJson className="h-8 w-8 text-chart-4" />;
  };

  return (
    <Card className="border-dashed">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Upload className="h-4 w-4" />
          Upload Data File
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          {...getRootProps()}
          className={`
            relative flex flex-col items-center justify-center 
            min-h-[200px] p-6 rounded-md border-2 border-dashed
            transition-colors cursor-pointer
            ${isDragActive ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}
            ${isUploading ? "pointer-events-none opacity-50" : ""}
          `}
          data-testid="dropzone-file-upload"
        >
          <input {...getInputProps()} data-testid="input-file-upload" />

          {selectedFile ? (
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="flex items-center gap-3">
                {getFileIcon(selectedFile.name)}
                <div>
                  <p className="font-medium">{selectedFile.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                {!isUploading && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSelection();
                    }}
                    data-testid="button-clear-file"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {isUploading && (
                <div className="w-full max-w-xs">
                  <Progress value={uploadProgress} className="h-2" />
                  <p className="text-xs text-center text-muted-foreground mt-2">
                    <Loader2 className="inline h-3 w-3 animate-spin mr-1" />
                    Processing file...
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              <Upload className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="font-medium mb-1">
                {isDragActive ? "Drop your file here" : "Drag & drop or click to upload"}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Supports CSV and JSON files up to 10MB
              </p>
              <div className="flex gap-2">
                <Badge variant="secondary" size="sm">
                  <FileSpreadsheet className="h-3 w-3 mr-1" />
                  CSV
                </Badge>
                <Badge variant="secondary" size="sm">
                  <FileJson className="h-3 w-3 mr-1" />
                  JSON
                </Badge>
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-md bg-destructive/10 text-destructive text-sm" data-testid="text-upload-error">
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
