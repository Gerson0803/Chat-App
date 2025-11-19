const { Pool } = require('pg');

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: 'postgresql://postgres:a3f9c8d4e7b2a1c5f6d8e9b0c4a7d6e3@161.97.173.46:5432/midatabase?schema=public',
});

async function checkDatabaseStructure() {
  try {
    const client = await pool.connect();
    
    console.log('Connected to database successfully');
    
    // Check table structure
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);
    
    console.log('Users table structure:');
    result.rows.forEach(row => {
      console.log(`- ${row.column_name} (${row.data_type})`);
    });
    
    // Check if there are any users
    const countResult = await client.query('SELECT COUNT(*) as count FROM users');
    console.log(`\nTotal users in database: ${countResult.rows[0].count}`);
    
    // Check a sample user if exists
    if (countResult.rows[0].count > 0) {
      const userResult = await client.query('SELECT * FROM users LIMIT 1');
      console.log('\nSample user data:');
      console.log(userResult.rows[0]);
    }
    
    client.release();
  } catch (error) {
    console.error('Error checking database structure:', error.message);
  } finally {
    await pool.end();
  }
}

checkDatabaseStructure();