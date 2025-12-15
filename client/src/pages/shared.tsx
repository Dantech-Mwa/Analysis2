import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Share2, BarChart3, Calendar, Loader2 } from "lucide-react";

interface SharedVisualization {
  visualization: {
    id: string;
    type: "bar" | "line" | "pie" | "table";
    title?: string;
    xAxis?: string;
    yAxis?: string;
    createdAt: string;
  };
  data: Record<string, any>[];
  columns: string[];
}

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function SharedPage() {
  const params = useParams<{ token: string }>();

  const { data, isLoading, error } = useQuery<SharedVisualization>({
    queryKey: ["/api/shares", params.token],
    enabled: !!params.token,
  });

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading visualization...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <Share2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Visualization Not Found</h2>
            <p className="text-muted-foreground">
              This shared link may have expired or doesn't exist.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { visualization, data: chartData, columns } = data;
  const xAxis = visualization.xAxis || columns[0] || "";
  const yAxis = visualization.yAxis || columns[1] || "";

  const processedData = chartData.slice(0, 50).map((row) => ({
    name: String(row[xAxis] || ""),
    value: Number(row[yAxis]) || 0,
  }));

  const pieData = (() => {
    const aggregated: Record<string, number> = {};
    chartData.forEach((row) => {
      const key = String(row[xAxis] || "Other");
      aggregated[key] = (aggregated[key] || 0) + (Number(row[yAxis]) || 0);
    });
    return Object.entries(aggregated)
      .slice(0, 10)
      .map(([name, value]) => ({ name, value }));
  })();

  return (
    <div className="h-full p-6 overflow-auto">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle className="text-xl flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  {visualization.title || "Shared Visualization"}
                </CardTitle>
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Created {new Date(visualization.createdAt).toLocaleDateString()}
                </div>
              </div>
              <Badge variant="secondary">
                {visualization.type.charAt(0).toUpperCase() + visualization.type.slice(1)} Chart
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[500px]" data-testid="shared-chart-container">
              {visualization.type === "bar" && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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

              {visualization.type === "line" && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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

              {visualization.type === "pie" && (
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
                      outerRadius={150}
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
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          <p>Powered by DataLens Analytics</p>
        </div>
      </div>
    </div>
  );
}

export function SharedListPage() {
  const { data: shares = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/shares"],
  });

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (shares.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <Share2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Shared Visualizations</h2>
            <p className="text-muted-foreground">
              Create a visualization and share it to see it here.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full p-6 overflow-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold mb-2">Shared Visualizations</h1>
          <p className="text-muted-foreground">
            View and manage your shared visualization links.
          </p>
        </div>

        <div className="grid gap-4">
          {shares.map((share: any) => (
            <Card key={share.id} data-testid={`card-share-${share.id}`}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <BarChart3 className="h-8 w-8 text-primary" />
                  <div>
                    <p className="font-medium">Visualization</p>
                    <p className="text-sm text-muted-foreground">
                      Created {new Date(share.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Badge variant={share.isPublic ? "default" : "secondary"}>
                  {share.isPublic ? "Public" : "Private"}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
