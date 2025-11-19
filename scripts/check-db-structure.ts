import { Pool } from 'pg';

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function checkUserTableStructure() {
  try {
    const client = await pool.connect();
    
    // Query to get column information
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);
    
    console.log('Users table structure:');
    console.table(result.rows);
    
    // Also check a sample user
    const userResult = await client.query('SELECT * FROM users LIMIT 1;');
    console.log('Sample user data:');
    console.log(userResult.rows[0]);
    
    client.release();
  } catch (error) {
    console.error('Error checking table structure:', error);
  } finally {
    await pool.end();
  }
}

checkUserTableStructure();