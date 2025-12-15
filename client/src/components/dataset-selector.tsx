import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Database, FileSpreadsheet, FileJson, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@shared/schema";

interface DatasetSelectorProps {
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  onSelect: (dataset: Dataset) => void;
  onDelete: (id: string) => void;
}

export function DatasetSelector({
  datasets,
  selectedDataset,
  onSelect,
  onDelete,
}: DatasetSelectorProps) {
  if (datasets.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Database className="h-4 w-4" />
        <span>No datasets uploaded yet</span>
      </div>
    );
  }

  const handleSelect = (id: string) => {
    const dataset = datasets.find((d) => d.id === id);
    if (dataset) {
      onSelect(dataset);
    }
  };

  const getFileIcon = (type: string) => {
    if (type === "csv") {
      return <FileSpreadsheet className="h-4 w-4 text-chart-2" />;
    }
    return <FileJson className="h-4 w-4 text-chart-4" />;
  };

  return (
    <div className="flex items-center gap-2">
      <Select
        value={selectedDataset?.id || ""}
        onValueChange={handleSelect}
      >
        <SelectTrigger className="w-[250px]" data-testid="select-dataset">
          <SelectValue placeholder="Select a dataset" />
        </SelectTrigger>
        <SelectContent>
          {datasets.map((dataset) => (
            <SelectItem key={dataset.id} value={dataset.id}>
              <div className="flex items-center gap-2">
                {getFileIcon(dataset.type)}
                <span className="truncate">{dataset.name}</span>
                <Badge variant="secondary" size="sm" className="ml-auto">
                  {dataset.rowCount} rows
                </Badge>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedDataset && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(selectedDataset.id)}
          data-testid="button-delete-dataset"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
