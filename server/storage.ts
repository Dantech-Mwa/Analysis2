import type {
  User,
  InsertUser,
  Dataset,
  InsertDataset,
  Query,
  InsertQuery,
  Visualization,
  InsertVisualization,
  Share,
  InsertShare,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { nanoid } from "nanoid";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Datasets
  getDatasets(): Promise<Dataset[]>;
  getDataset(id: string): Promise<Dataset | undefined>;
  createDataset(dataset: InsertDataset): Promise<Dataset>;
  deleteDataset(id: string): Promise<void>;

  // Queries
  getQueries(): Promise<Query[]>;
  getSavedQueries(): Promise<Query[]>;
  getQueryHistory(): Promise<Query[]>;
  getQuery(id: string): Promise<Query | undefined>;
  createQuery(query: InsertQuery): Promise<Query>;
  updateQuery(id: string, updates: Partial<Query>): Promise<Query | undefined>;
  deleteQuery(id: string): Promise<void>;

  // Visualizations
  getVisualizations(): Promise<Visualization[]>;
  getVisualization(id: string): Promise<Visualization | undefined>;
  getVisualizationByQueryId(queryId: string): Promise<Visualization | undefined>;
  createVisualization(viz: InsertVisualization): Promise<Visualization>;
  updateVisualization(id: string, updates: Partial<Visualization>): Promise<Visualization | undefined>;

  // Shares
  getShares(): Promise<Share[]>;
  getShare(id: string): Promise<Share | undefined>;
  getShareByToken(token: string): Promise<Share | undefined>;
  createShare(share: InsertShare): Promise<Share>;
  deleteShare(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private datasets: Map<string, Dataset>;
  private queries: Map<string, Query>;
  private visualizations: Map<string, Visualization>;
  private shares: Map<string, Share>;

  constructor() {
    this.users = new Map();
    this.datasets = new Map();
    this.queries = new Map();
    this.visualizations = new Map();
    this.shares = new Map();
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Datasets
  async getDatasets(): Promise<Dataset[]> {
    return Array.from(this.datasets.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  async getDataset(id: string): Promise<Dataset | undefined> {
    return this.datasets.get(id);
  }

  async createDataset(dataset: InsertDataset): Promise<Dataset> {
    const id = randomUUID();
    const newDataset: Dataset = {
      ...dataset,
      id,
      uploadedAt: new Date().toISOString(),
    };
    this.datasets.set(id, newDataset);
    return newDataset;
  }

  async deleteDataset(id: string): Promise<void> {
    this.datasets.delete(id);
  }

  // Queries
  async getQueries(): Promise<Query[]> {
    return Array.from(this.queries.values()).sort(
      (a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime()
    );
  }

  async getSavedQueries(): Promise<Query[]> {
    return Array.from(this.queries.values())
      .filter((q) => q.isSaved)
      .sort((a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime());
  }

  async getQueryHistory(): Promise<Query[]> {
    return Array.from(this.queries.values())
      .filter((q) => !q.isSaved)
      .sort((a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime())
      .slice(0, 20);
  }

  async getQuery(id: string): Promise<Query | undefined> {
    return this.queries.get(id);
  }

  async createQuery(query: InsertQuery): Promise<Query> {
    const id = randomUUID();
    const newQuery: Query = {
      ...query,
      id,
      executedAt: new Date().toISOString(),
    };
    this.queries.set(id, newQuery);
    return newQuery;
  }

  async updateQuery(id: string, updates: Partial<Query>): Promise<Query | undefined> {
    const query = this.queries.get(id);
    if (!query) return undefined;
    const updated = { ...query, ...updates };
    this.queries.set(id, updated);
    return updated;
  }

  async deleteQuery(id: string): Promise<void> {
    this.queries.delete(id);
  }

  // Visualizations
  async getVisualizations(): Promise<Visualization[]> {
    return Array.from(this.visualizations.values());
  }

  async getVisualization(id: string): Promise<Visualization | undefined> {
    return this.visualizations.get(id);
  }

  async getVisualizationByQueryId(queryId: string): Promise<Visualization | undefined> {
    return Array.from(this.visualizations.values()).find((v) => v.queryId === queryId);
  }

  async createVisualization(viz: InsertVisualization): Promise<Visualization> {
    const id = randomUUID();
    const newViz: Visualization = {
      ...viz,
      id,
      createdAt: new Date().toISOString(),
    };
    this.visualizations.set(id, newViz);
    return newViz;
  }

  async updateVisualization(
    id: string,
    updates: Partial<Visualization>
  ): Promise<Visualization | undefined> {
    const viz = this.visualizations.get(id);
    if (!viz) return undefined;
    const updated = { ...viz, ...updates };
    this.visualizations.set(id, updated);
    return updated;
  }

  // Shares
  async getShares(): Promise<Share[]> {
    return Array.from(this.shares.values());
  }

  async getShare(id: string): Promise<Share | undefined> {
    return this.shares.get(id);
  }

  async getShareByToken(token: string): Promise<Share | undefined> {
    return Array.from(this.shares.values()).find((s) => s.shareToken === token);
  }

  async createShare(share: InsertShare): Promise<Share> {
    const id = randomUUID();
    const shareToken = nanoid(12);
    const newShare: Share = {
      ...share,
      id,
      shareToken,
      createdAt: new Date().toISOString(),
    };
    this.shares.set(id, newShare);
    return newShare;
  }

  async deleteShare(id: string): Promise<void> {
    this.shares.delete(id);
  }
}

export const storage = new MemStorage();
