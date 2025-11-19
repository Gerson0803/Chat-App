import { Pool } from 'pg';

// Database configuration
export const dbConfig = {
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'midatabase',
  password: process.env.DB_PASSWORD || 'tu_contraseña', // Replace with your actual password
  port: parseInt(process.env.DB_PORT || '5432'),
};

// Create a new pool using the configuration
const pool = new Pool(dbConfig);

export default pool;
