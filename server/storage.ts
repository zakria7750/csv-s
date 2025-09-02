import { csvRecords, type CsvRecord, type InsertCsvRecord, type User, type InsertUser } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // CSV Record methods
  createCsvRecord(record: InsertCsvRecord): Promise<CsvRecord>;
  createCsvRecords(records: InsertCsvRecord[]): Promise<CsvRecord[]>;
  getCsvRecords(): Promise<CsvRecord[]>;
  updateCsvRecord(id: number, record: Partial<InsertCsvRecord>): Promise<CsvRecord | undefined>;
  deleteCsvRecord(id: number): Promise<boolean>;
  clearAllCsvRecords(): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(csvRecords).where(eq(csvRecords.id, parseInt(id)));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // This is kept for compatibility but not used in CSV processing
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    return user;
  }

  async createCsvRecord(record: InsertCsvRecord): Promise<CsvRecord> {
    const [created] = await db
      .insert(csvRecords)
      .values(record)
      .returning();
    return created;
  }

  async createCsvRecords(records: InsertCsvRecord[]): Promise<CsvRecord[]> {
    if (records.length === 0) return [];
    
    const created = await db
      .insert(csvRecords)
      .values(records)
      .returning();
    return created;
  }

  async getCsvRecords(): Promise<CsvRecord[]> {
    return await db.select().from(csvRecords);
  }

  async updateCsvRecord(id: number, record: Partial<InsertCsvRecord>): Promise<CsvRecord | undefined> {
    const [updated] = await db
      .update(csvRecords)
      .set(record)
      .where(eq(csvRecords.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCsvRecord(id: number): Promise<boolean> {
    const result = await db
      .delete(csvRecords)
      .where(eq(csvRecords.id, id));
    return result.rowCount > 0;
  }

  async clearAllCsvRecords(): Promise<boolean> {
    await db.delete(csvRecords);
    return true;
  }
}

export const storage = new DatabaseStorage();
