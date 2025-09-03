// import { Pool, neonConfig } from '@neondatabase/serverless';
// import { drizzle } from 'drizzle-orm/neon-serverless';
// import ws from "ws";
// import * as schema from "@shared/schema";

// neonConfig.webSocketConstructor = ws;

// if (!process.env.DATABASE_URL) {
//   throw new Error(
//     "DATABASE_URL must be set. Did you forget to provision a database?",
//   );
// }

// export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
// export const db = drizzle({ client: pool, schema });
// db.ts
import * as schema from "@shared/schema";
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";

// محاولة قراءة DATABASE_URL
const databaseUrl = process.env.DATABASE_URL;

let pool: any;
let db: any;

if (!databaseUrl) {
  console.warn("⚠ DATABASE_URL not set. Running without a database.");
  // إنشاء كائن وهمي بدل قاعدة البيانات
  pool = {};
  db = {}; 
} else {
  // إذا متغير البيئة موجود، استخدم الكود الأصلي
  neonConfig.webSocketConstructor = ws;

  pool = new Pool({ connectionString: databaseUrl });
  db = drizzle({ client: pool, schema });
}

export { pool, db };
export default db;