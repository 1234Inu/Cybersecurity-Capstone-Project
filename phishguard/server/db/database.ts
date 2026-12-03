import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

function resolveWritableDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return process.env.DATABASE_PATH;
  }
  const cwdPath = path.resolve(process.cwd(), 'phishguard.db');
  try {
    fs.accessSync(path.dirname(cwdPath), fs.constants.W_OK);
    return cwdPath;
  } catch {
    return '/tmp/phishguard.db';
  }
}

let dbInstance: Database.Database | null = null;

function openAndInitDb(dbPath: string, schemaSql: string): Database.Database {
  const db = new Database(dbPath);
  try {
    db.pragma('journal_mode = WAL');
  } catch {
    // Ignore WAL pragma error on filesystems that disallow shared memory files
  }
  db.pragma('foreign_keys = ON');
  db.exec(schemaSql);

  const templateCols = db
    .prepare(`PRAGMA table_info(phishing_templates)`)
    .all() as Array<{ name: string }>;
  if (!templateCols.some((c) => c.name === 'template_type')) {
    db.exec(
      `ALTER TABLE phishing_templates ADD COLUMN template_type TEXT NOT NULL DEFAULT 'phishing' CHECK(template_type IN ('phishing', 'non_phishing'))`
    );
  }

  return db;
}

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveWritableDbPath();
  const schemaPath = path.resolve(process.cwd(), 'server/db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

  try {
    dbInstance = openAndInitDb(dbPath, schemaSql);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'SQLITE_NOTADB' || code === 'SQLITE_CORRUPT') {
      for (const suffix of ['', '-wal', '-shm']) {
        try {
          if (fs.existsSync(`${dbPath}${suffix}`)) {
            fs.unlinkSync(`${dbPath}${suffix}`);
          }
        } catch {
          // Ignore cleanup failure
        }
      }
      dbInstance = openAndInitDb(dbPath, schemaSql);
    } else {
      throw err;
    }
  }

  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
