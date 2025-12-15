import { useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Share2 } from "lucide-react";
import type { Visualization } from "@shared/schema";

interface DataVisualizationProps {
  data: Record<string, any>[];
  columns: string[];
  visualization: Visualization | null;
  onVisualizationChange: (viz: Partial<Visualization>) => void;
  onShare?: () => void;
}

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function DataVisualization({
  data,
  columns,
  visualization,
  onVisualizationChange,
  onShare,
}: DataVisualizationProps) {
  const [chartType, setChartType] = useState<Visualization["type"]>(
    visualization?.type || "bar"
  );
  const [xAxis, setXAxis] = useState<string>(visualization?.xAxis || columns[0] || "");
  const [yAxis, setYAxis] = useState<string>(visualization?.yAxis || columns[1] || "");

  const numericColumns = useMemo(() => {
    if (data.length === 0) return [];
    return columns.filter((col) => {
      const sample = data.find((row) => row[col] != null)?.[col];
      return typeof sample === "number";
    });
  }, [data, columns]);

  const stringColumns = useMemo(() => {
    if (data.length === 0) return [];
    return columns.filter((col) => {
      const sample = data.find((row) => row[col] != null)?.[col];
      return typeof sample === "string";
    });
  }, [data, columns]);

  const handleChartTypeChange = (type: Visualization["type"]) => {
    setChartType(type);
    onVisualizationChange({ type });
  };

  const handleXAxisChange = (value: string) => {
    setXAxis(value);
    onVisualizationChange({ xAxis: value });
  };

  const handleYAxisChange = (value: string) => {
    setYAxis(value);
    onVisualizationChange({ yAxis: value });
  };

  const chartData = useMemo(() => {
    if (!xAxis || !yAxis) return [];
    return data.slice(0, 50).map((row) => ({
      name: String(row[xAxis] || ""),
      value: Number(row[yAxis]) || 0,
    }));
  }, [data, xAxis, yAxis]);

  const pieData = useMemo(() => {
    if (!xAxis || !yAxis) return [];
    const aggregated: Record<string, number> = {};
    data.forEach((row) => {
      const key = String(row[xAxis] || "Other");
      aggregated[key] = (aggregated[key] || 0) + (Number(row[yAxis]) || 0);
    });
    return Object.entries(aggregated)
      .slice(0, 10)
      .map(([name, value]) => ({ name, value }));
  }, [data, xAxis, yAxis]);

  if (data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        No data available for visualization
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-end gap-4 flex-wrap pb-4 border-b">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Chart Type</Label>
          <Select value={chartType} onValueChange={(v) => handleChartTypeChange(v as Visualization["type"])}>
            <SelectTrigger className="w-[140px]" data-testid="select-chart-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bar">Bar Chart</SelectItem>
              <SelectItem value="line">Line Chart</SelectItem>
              <SelectItem value="pie">Pie Chart</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">X-Axis / Category</Label>
          <Select value={xAxis} onValueChange={handleXAxisChange}>
            <SelectTrigger className="w-[160px]" data-testid="select-x-axis">
              <SelectValue placeholder="Select column" />
            </SelectTrigger>
            <SelectContent>
              {columns.map((col) => (
                <SelectItem key={col} value={col}>
                  {col}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Y-Axis / Value</Label>
          <Select value={yAxis} onValueChange={handleYAxisChange}>
            <SelectTrigger className="w-[160px]" data-testid="select-y-axis">
              <SelectValue placeholder="Select column" />
            </SelectTrigger>
            <SelectContent>
              {numericColumns.length > 0
                ? numericColumns.map((col) => (
                    <SelectItem key={col} value={col}>
                      {col}
                    </SelectItem>
                  ))
                : columns.map((col) => (
                    <SelectItem key={col} value={col}>
                      {col}
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
        </div>

        {onShare && (
          <Button variant="outline" size="sm" onClick={onShare} data-testid="button-share-viz">
            <Share2 className="h-4 w-4 mr-1" />
            Share
          </Button>
        )}
      </div>

      <div className="flex-1 min-h-[300px]" data-testid="chart-container">
        {chartType === "bar" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={60}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
              />
              <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {chartType === "line" && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={60}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_COLORS[0]}
                strokeWidth={2}
                dot={{ fill: CHART_COLORS[0], strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}

        {chartType === "pie" && (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name} (${(percent * 100).toFixed(0)}%)`
                }
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={CHART_COLORS[index % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
