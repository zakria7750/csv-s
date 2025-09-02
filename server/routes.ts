import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { csvRecordValidationSchema, type CsvRowData } from "@shared/schema";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

interface ProcessedRow {
  rowIndex: number;
  data: CsvRowData;
  errors: string[];
  isValid: boolean;
}

interface ProcessedCsvData {
  validRows: ProcessedRow[];
  invalidRows: ProcessedRow[];
  totalRows: number;
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Upload and process CSV file
  app.post("/api/csv/upload", upload.single("csvFile"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString("utf-8");
      
      // Parse CSV using Papa Parse
      const parseResult = Papa.parse(csvContent, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => {
          // Normalize headers to match our schema
          const headerMap: Record<string, string> = {
            'name': 'name',
            'email': 'email',
            'timespent': 'timeSpent',
            'time_spent': 'timeSpent',
            'time spent': 'timeSpent',
            'phonenumber': 'phoneNumber',
            'phone_number': 'phoneNumber',
            'phone number': 'phoneNumber',
          };
          return headerMap[header.toLowerCase()] || header;
        }
      });

      if (parseResult.errors.length > 0) {
        return res.status(400).json({ 
          message: "CSV parsing failed", 
          errors: parseResult.errors 
        });
      }

      const processedData: ProcessedCsvData = {
        validRows: [],
        invalidRows: [],
        totalRows: parseResult.data.length
      };

      // Validate each row
      parseResult.data.forEach((row: any, index: number) => {
        const processedRow: ProcessedRow = {
          rowIndex: index + 1,
          data: row,
          errors: [],
          isValid: false
        };

        try {
          // Validate the row data
          const validatedData = csvRecordValidationSchema.parse(row);
          processedRow.data = validatedData;
          processedRow.isValid = true;
          processedData.validRows.push(processedRow);
        } catch (error) {
          if (error instanceof z.ZodError) {
            processedRow.errors = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
          } else {
            processedRow.errors = ['Unknown validation error'];
          }
          processedData.invalidRows.push(processedRow);
        }
      });

      res.json(processedData);
    } catch (error) {
      console.error("CSV upload error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Save valid CSV records to database
  app.post("/api/csv/save", async (req, res) => {
    try {
      const { records } = req.body;
      
      if (!Array.isArray(records) || records.length === 0) {
        return res.status(400).json({ message: "No valid records to save" });
      }

      // Validate all records before saving
      const validRecords = [];
      for (const record of records) {
        try {
          const validatedRecord = csvRecordValidationSchema.parse(record);
          validRecords.push(validatedRecord);
        } catch (error) {
          return res.status(400).json({ 
            message: "Invalid record data", 
            error: error instanceof z.ZodError ? error.errors : 'Validation failed' 
          });
        }
      }

      const savedRecords = await storage.createCsvRecords(validRecords);
      
      res.json({ 
        message: `Successfully saved ${savedRecords.length} records`,
        count: savedRecords.length,
        records: savedRecords
      });
    } catch (error) {
      console.error("Save records error:", error);
      res.status(500).json({ message: "Failed to save records to database" });
    }
  });

  // Get all CSV records
  app.get("/api/csv/records", async (req, res) => {
    try {
      const records = await storage.getCsvRecords();
      res.json(records);
    } catch (error) {
      console.error("Get records error:", error);
      res.status(500).json({ message: "Failed to retrieve records" });
    }
  });

  // Update a specific CSV record
  app.patch("/api/csv/records/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      // Validate the update data
      const validatedData = csvRecordValidationSchema.partial().parse(updateData);
      
      const updatedRecord = await storage.updateCsvRecord(id, validatedData);
      
      if (!updatedRecord) {
        return res.status(404).json({ message: "Record not found" });
      }

      res.json(updatedRecord);
    } catch (error) {
      console.error("Update record error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update record" });
    }
  });

  // Delete a specific CSV record
  app.delete("/api/csv/records/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteCsvRecord(id);
      
      if (!success) {
        return res.status(404).json({ message: "Record not found" });
      }

      res.json({ message: "Record deleted successfully" });
    } catch (error) {
      console.error("Delete record error:", error);
      res.status(500).json({ message: "Failed to delete record" });
    }
  });

  // Clear all CSV records
  app.delete("/api/csv/records", async (req, res) => {
    try {
      await storage.clearAllCsvRecords();
      res.json({ message: "All records cleared successfully" });
    } catch (error) {
      console.error("Clear records error:", error);
      res.status(500).json({ message: "Failed to clear records" });
    }
  });

  // Export records to Excel
  app.post("/api/csv/export", async (req, res) => {
    try {
      const { records } = req.body;
      console.log("Export request received. Records count:", records?.length);
      console.log("First record sample:", records?.[0]);
      
      if (!Array.isArray(records) || records.length === 0) {
        console.log("No records to export");
        return res.status(400).json({ message: "No records to export" });
      }

      // Create a new workbook
      const workbook = XLSX.utils.book_new();
      
      // Prepare data for Excel export with Arabic headers
      const excelData = records.map((record: any) => ({
        'الاسم': record.name || '',
        'البريد الإلكتروني': record.email || '',
        'الوقت المستغرق': record.timeSpent || 0,
        'رقم الهاتف': record.phoneNumber || ''
      }));

      console.log("Excel data prepared:", excelData.length, "rows");
      console.log("Sample Excel row:", excelData[0]);

      // Create worksheet
      const worksheet = XLSX.utils.json_to_sheet(excelData);
      
      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, "بيانات CSV");

      // Generate Excel file buffer
      const excelBuffer = XLSX.write(workbook, { 
        bookType: 'xlsx', 
        type: 'buffer' 
      });

      console.log("Excel buffer generated, size:", excelBuffer.length);

      // Set response headers for file download
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="تصدير_البيانات.xlsx"');
      
      res.send(excelBuffer);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
