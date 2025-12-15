import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table2, Hash, Type, ToggleLeft, Calendar } from "lucide-react";
import type { Dataset, DatasetColumn } from "@shared/schema";

interface SchemaViewerProps {
  dataset: Dataset | null;
}

export function SchemaViewer({ dataset }: SchemaViewerProps) {
  if (!dataset) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Table2 className="h-4 w-4" />
            Schema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Select a dataset to view its schema
          </p>
        </CardContent>
      </Card>
    );
  }

  const getTypeIcon = (type: DatasetColumn["type"]) => {
    switch (type) {
      case "number":
        return <Hash className="h-3 w-3" />;
      case "string":
        return <Type className="h-3 w-3" />;
      case "boolean":
        return <ToggleLeft className="h-3 w-3" />;
      case "date":
        return <Calendar className="h-3 w-3" />;
      default:
        return <Type className="h-3 w-3" />;
    }
  };

  const getTypeBadgeVariant = (type: DatasetColumn["type"]) => {
    switch (type) {
      case "number":
        return "default";
      case "string":
        return "secondary";
      case "boolean":
        return "outline";
      case "date":
        return "secondary";
      default:
        return "secondary";
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Table2 className="h-4 w-4" />
          Schema: {dataset.name}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[200px]">
          <div className="space-y-2">
            {dataset.columns.map((col, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50"
                data-testid={`schema-column-${col.name}`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">{col.name}</span>
                </div>
                <Badge variant={getTypeBadgeVariant(col.type)} size="sm">
                  {getTypeIcon(col.type)}
                  <span className="ml-1">{col.type}</span>
                </Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="mt-4 pt-4 border-t">
          <p className="text-xs text-muted-foreground">
            {dataset.columns.length} columns • {dataset.rowCount.toLocaleString()} rows
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
