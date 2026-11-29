import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function initDatabase() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'SIMAK';

  console.log(`[Database Init] Menghubungkan ke MySQL di ${host}:${port} sebagai user '${user}'...`);

  // Step 1: Connect without database to create database if not exists
  let connection;
  try {
    connection = await mysql.createConnection({ host, port, user, password });
    console.log(`[Database Init] Terhubung ke MySQL server.`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    console.log(`[Database Init] Database '${dbName}' dipastikan ada/berhasil dibuat.`);
    await connection.end();
  } catch (err: any) {
    console.error(`[Database Init Error] Gagal menghubungi MySQL server:`, err.message);
    process.exit(1);
  }

  // Step 2: Connect to database SIMAK and execute schema.sql
  try {
    const db = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database: dbName,
      multipleStatements: true,
    });
    console.log(`[Database Init] Terhubung ke database '${dbName}'. Menjalankan schema.sql...`);

    const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf-8');

    await db.query(sql);
    console.log(`[Database Init] Skema tabel dan data awal berhasil dieksekusi di database '${dbName}'!`);

    const [tables]: any = await db.query('SHOW TABLES;');
    console.log(`[Database Init] Daftar tabel aktif:`, tables.map((t: any) => Object.values(t)[0]));

    await db.end();
    console.log(`[Database Init] Migrasi database selesai.`);
  } catch (err: any) {
    console.error(`[Database Init Error] Gagal mengeksekusi skema:`, err.message);
    process.exit(1);
  }
}

initDatabase();
