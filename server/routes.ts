import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import Papa from "papaparse";
import alasql from "alasql";
import OpenAI from "openai";
import type { DatasetColumn, Dataset } from "@shared/schema";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
// Lazy initialization to avoid crashing on startup if API key is missing
let openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key is not configured. Please add your OPENAI_API_KEY.");
    }
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

// In-memory data store for SQL execution
const dataStore: Map<string, any[]> = new Map();

function detectColumnType(values: any[]): DatasetColumn["type"] {
  const samples = values.filter((v) => v != null && v !== "").slice(0, 100);
  if (samples.length === 0) return "string";

  const allNumbers = samples.every((v) => !isNaN(Number(v)) && v !== "");
  if (allNumbers) return "number";

  const allBooleans = samples.every((v) => 
    typeof v === "boolean" || v === "true" || v === "false" || v === "0" || v === "1"
  );
  if (allBooleans) return "boolean";

  const datePattern = /^\d{4}-\d{2}-\d{2}|^\d{2}\/\d{2}\/\d{4}/;
  const allDates = samples.every((v) => datePattern.test(String(v)));
  if (allDates) return "date";

  return "string";
}

function parseData(content: string, type: "csv" | "json"): { data: any[]; columns: DatasetColumn[] } {
  let data: any[];
  
  if (type === "csv") {
    const result = Papa.parse(content, { header: true, skipEmptyLines: true, dynamicTyping: true });
    data = result.data as any[];
  } else {
    const parsed = JSON.parse(content);
    data = Array.isArray(parsed) ? parsed : [parsed];
  }

  if (data.length === 0) {
    return { data: [], columns: [] };
  }

  const columnNames = Object.keys(data[0]);
  const columns: DatasetColumn[] = columnNames.map((name) => ({
    name,
    type: detectColumnType(data.map((row) => row[name])),
  }));

  // Convert types for numeric columns
  data = data.map((row) => {
    const newRow: any = {};
    for (const col of columns) {
      const val = row[col.name];
      if (col.type === "number" && val != null && val !== "") {
        newRow[col.name] = Number(val);
      } else if (col.type === "boolean") {
        newRow[col.name] = val === true || val === "true" || val === "1";
      } else {
        newRow[col.name] = val;
      }
    }
    return newRow;
  });

  return { data, columns };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Upload dataset
  app.post("/api/datasets/upload", upload.single("file"), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const content = file.buffer.toString("utf-8");
      const fileName = file.originalname;
      const type = fileName.endsWith(".json") ? "json" : "csv";

      const { data, columns } = parseData(content, type);
      
      if (data.length === 0) {
        return res.status(400).json({ message: "File contains no data" });
      }

      const dataset = await storage.createDataset({
        name: fileName,
        type,
        columns,
        data,
        rowCount: data.length,
      });

      // Store data for SQL execution
      dataStore.set(dataset.id, data);

      res.json(dataset);
    } catch (error: any) {
      console.error("Upload error:", error);
      res.status(500).json({ message: error.message || "Failed to upload file" });
    }
  });

  // Get all datasets
  app.get("/api/datasets", async (_req: Request, res: Response) => {
    try {
      const datasets = await storage.getDatasets();
      // Return datasets without the full data array for listing
      const result = datasets.map((d) => ({
        ...d,
        data: [], // Don't send full data in listing
      }));
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get single dataset
  app.get("/api/datasets/:id", async (req: Request, res: Response) => {
    try {
      const dataset = await storage.getDataset(req.params.id);
      if (!dataset) {
        return res.status(404).json({ message: "Dataset not found" });
      }
      res.json(dataset);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Delete dataset
  app.delete("/api/datasets/:id", async (req: Request, res: Response) => {
    try {
      await storage.deleteDataset(req.params.id);
      dataStore.delete(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Translate natural language to SQL
  app.post("/api/queries/translate", async (req: Request, res: Response) => {
    try {
      const { question, datasetId } = req.body;
      
      if (!question || !datasetId) {
        return res.status(400).json({ message: "Question and datasetId required" });
      }

      const dataset = await storage.getDataset(datasetId);
      if (!dataset) {
        return res.status(404).json({ message: "Dataset not found" });
      }

      const schemaDescription = dataset.columns
        .map((col) => `${col.name} (${col.type})`)
        .join(", ");

      const sampleData = dataset.data.slice(0, 3);

      const prompt = `You are a SQL expert. Convert the following natural language question to a SQL query.

Table name: data
Columns: ${schemaDescription}

Sample data:
${JSON.stringify(sampleData, null, 2)}

Question: ${question}

Return only valid SQL query. Use standard SQL syntax. The table is named "data".
Do not include any explanation, just the SQL query.`;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        max_completion_tokens: 500,
      });

      const sql = response.choices[0].message.content?.trim() || "";

      res.json({ sql, explanation: "Query generated from natural language" });
    } catch (error: any) {
      console.error("Translation error:", error);
      res.status(500).json({ message: error.message || "Failed to translate query" });
    }
  });

  // Execute SQL query
  app.post("/api/queries/execute", async (req: Request, res: Response) => {
    try {
      const { sql, datasetId, naturalLanguage } = req.body;

      if (!sql || !datasetId) {
        return res.status(400).json({ message: "SQL and datasetId required" });
      }

      const dataset = await storage.getDataset(datasetId);
      if (!dataset) {
        return res.status(404).json({ message: "Dataset not found" });
      }

      // Ensure data is in memory
      if (!dataStore.has(datasetId)) {
        dataStore.set(datasetId, dataset.data);
      }

      const startTime = Date.now();
      
      // Execute SQL with alasql
      const data = dataStore.get(datasetId) || [];
      const results = alasql(sql, [data]);
      
      const executionTimeMs = Date.now() - startTime;

      const columns = results.length > 0 ? Object.keys(results[0]) : [];

      // Create query record
      const query = await storage.createQuery({
        sql,
        datasetId,
        naturalLanguage,
        results,
        executionTimeMs,
        isSaved: false,
      });

      // Auto-generate visualization
      const visualization = await storage.createVisualization({
        queryId: query.id,
        type: "bar",
        xAxis: columns[0],
        yAxis: columns[1] || columns[0],
      });

      res.json({
        query,
        results: {
          results,
          columns,
          rowCount: results.length,
          executionTimeMs,
        },
        visualization,
      });
    } catch (error: any) {
      console.error("Execution error:", error);
      res.status(500).json({ message: error.message || "Failed to execute query" });
    }
  });

  // Save query
  app.post("/api/queries/save", async (req: Request, res: Response) => {
    try {
      const { sql, datasetId, naturalLanguage, name } = req.body;

      const query = await storage.createQuery({
        sql,
        datasetId,
        naturalLanguage,
        name,
        isSaved: true,
      });

      res.json(query);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get saved queries
  app.get("/api/queries/saved", async (_req: Request, res: Response) => {
    try {
      const queries = await storage.getSavedQueries();
      res.json(queries);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get query history
  app.get("/api/queries/history", async (_req: Request, res: Response) => {
    try {
      const queries = await storage.getQueryHistory();
      res.json(queries);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Create share link
  app.post("/api/shares", async (req: Request, res: Response) => {
    try {
      const { visualizationId, isPublic } = req.body;

      if (!visualizationId) {
        return res.status(400).json({ message: "Visualization ID required" });
      }

      const visualization = await storage.getVisualization(visualizationId);
      if (!visualization) {
        return res.status(404).json({ message: "Visualization not found" });
      }

      const share = await storage.createShare({
        visualizationId,
        isPublic: isPublic !== false,
      });

      res.json(share);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get all shares
  app.get("/api/shares", async (_req: Request, res: Response) => {
    try {
      const shares = await storage.getShares();
      res.json(shares);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get shared visualization by token
  app.get("/api/shares/:token", async (req: Request, res: Response) => {
    try {
      const share = await storage.getShareByToken(req.params.token);
      if (!share) {
        return res.status(404).json({ message: "Share not found" });
      }

      const visualization = await storage.getVisualization(share.visualizationId);
      if (!visualization) {
        return res.status(404).json({ message: "Visualization not found" });
      }

      const query = await storage.getQuery(visualization.queryId);
      if (!query) {
        return res.status(404).json({ message: "Query not found" });
      }

      res.json({
        visualization,
        data: query.results || [],
        columns: query.results?.length ? Object.keys(query.results[0]) : [],
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return httpServer;
}
