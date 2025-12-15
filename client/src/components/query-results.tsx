import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  ChevronLeft,
  ChevronRight,
  Table2,
  BarChart3,
  Clock,
  Rows3,
} from "lucide-react";
import { DataVisualization } from "./data-visualization";
import type { ExecuteQueryResponse, Visualization } from "@shared/schema";

interface QueryResultsProps {
  results: ExecuteQueryResponse | null;
  visualization: Visualization | null;
  onVisualizationChange: (viz: Partial<Visualization>) => void;
  isLoading: boolean;
}

const PAGE_SIZE = 20;

export function QueryResults({
  results,
  visualization,
  onVisualizationChange,
  isLoading,
}: QueryResultsProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  if (isLoading) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center py-12">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="h-8 w-8 rounded-full bg-muted" />
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-3 w-24 rounded bg-muted" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center py-12">
          <Table2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Run a query to see results here
          </p>
        </CardContent>
      </Card>
    );
  }

  const { results: data, columns, rowCount, executionTimeMs } = results;

  const sortedData = [...data].sort((a, b) => {
    if (!sortColumn) return 0;
    const aVal = a[sortColumn];
    const bVal = b[sortColumn];
    if (aVal === bVal) return 0;
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    const comparison = aVal < bVal ? -1 : 1;
    return sortDirection === "asc" ? comparison : -comparison;
  });

  const totalPages = Math.ceil(sortedData.length / PAGE_SIZE);
  const paginatedData = sortedData.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE
  );

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const formatCellValue = (value: any): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "object") return JSON.stringify(value);
    if (typeof value === "number") {
      return Number.isInteger(value)
        ? value.toLocaleString()
        : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    return String(value);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2 flex-shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <CardTitle className="text-base font-medium">Query Results</CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="secondary" size="sm">
              <Rows3 className="h-3 w-3 mr-1" />
              {rowCount.toLocaleString()} rows
            </Badge>
            <Badge variant="secondary" size="sm">
              <Clock className="h-3 w-3 mr-1" />
              {executionTimeMs}ms
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 min-h-0 pb-4">
        <Tabs defaultValue="table" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="table" data-testid="tab-results-table">
              <Table2 className="h-3 w-3 mr-1" />
              Table
            </TabsTrigger>
            <TabsTrigger value="chart" data-testid="tab-results-chart">
              <BarChart3 className="h-3 w-3 mr-1" />
              Visualization
            </TabsTrigger>
          </TabsList>

          <TabsContent value="table" className="flex-1 min-h-0 mt-0">
            <div className="flex flex-col h-full">
              <ScrollArea className="flex-1 border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {columns.map((col) => (
                        <TableHead
                          key={col}
                          className="font-medium text-xs uppercase tracking-wide cursor-pointer hover:bg-muted/50 whitespace-nowrap"
                          onClick={() => handleSort(col)}
                          data-testid={`header-${col}`}
                        >
                          <div className="flex items-center gap-1">
                            {col}
                            {sortColumn === col && (
                              <span className="text-primary">
                                {sortDirection === "asc" ? "↑" : "↓"}
                              </span>
                            )}
                          </div>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.map((row, idx) => (
                      <TableRow key={idx} data-testid={`row-${idx}`}>
                        {columns.map((col) => (
                          <TableCell
                            key={col}
                            className="text-sm font-mono whitespace-nowrap"
                          >
                            {formatCellValue(row[col])}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Showing {currentPage * PAGE_SIZE + 1}-
                    {Math.min((currentPage + 1) * PAGE_SIZE, sortedData.length)}{" "}
                    of {sortedData.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm">
                      {currentPage + 1} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
                      }
                      disabled={currentPage === totalPages - 1}
                      data-testid="button-next-page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="chart" className="flex-1 min-h-0 mt-0">
            <DataVisualization
              data={data}
              columns={columns}
              visualization={visualization}
              onVisualizationChange={onVisualizationChange}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
