import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const csvRecords = pgTable("csv_records", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  timeSpent: integer("time_spent").notNull(),
  phoneNumber: text("phone_number").notNull(),
  uploadedAt: timestamp("uploaded_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCsvRecordSchema = createInsertSchema(csvRecords).omit({
  id: true,
  uploadedAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format"),
  timeSpent: z.number().int().min(0, "Time spent must be a positive number"),
  phoneNumber: z.string().regex(/^\+?[\d\s\-\(\)]{7,}$/, "Invalid phone number format"),
});

export const csvRecordValidationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format"),
  timeSpent: z.union([
    z.number().int().min(0),
    z.string().transform((val) => {
      const num = parseInt(val, 10);
      if (isNaN(num)) throw new Error("Time spent must be a number");
      if (num < 0) throw new Error("Time spent must be a positive number");
      return num;
    })
  ]),
  phoneNumber: z.string().regex(/^\+?[\d\s\-\(\)]{7,}$/, "Invalid phone number format"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type CsvRecord = typeof csvRecords.$inferSelect;
export type InsertCsvRecord = z.infer<typeof insertCsvRecordSchema>;
export type CsvRowData = z.infer<typeof csvRecordValidationSchema>;
