const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function checkUsers() {
  try {
    console.log('Checking database connection...');
    
    // Get a client from the pool
    const client = await pool.connect();
    
    try {
      // Query the database for users
      const result = await client.query(
        'SELECT id, email, username, created_at FROM users ORDER BY id'
      );
      
      console.log(`Found ${result.rows.length} users:`);
      result.rows.forEach(user => {
        console.log(`- ID: ${user.id}, Email: ${user.email}, Username: ${user.username}, Created: ${user.created_at}`);
      });
      
      if (result.rows.length === 0) {
        console.log('No users found in the database.');
        console.log('Creating a test user...');
        
        // Create a test user
        const email = 'test@example.com';
        const username = 'testuser';
        const plainPassword = 'testpassword';
        
        // Hash the password
        const hashedPassword = await bcrypt.hash(plainPassword, 10);
        
        const createUserResult = await client.query(
          'INSERT INTO users (email, username, password) VALUES ($1, $2, $3) RETURNING id, email, username',
          [email, username, hashedPassword]
        );
        
        console.log('Test user created successfully:');
        console.log(createUserResult.rows[0]);
      }
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error('Error checking/creating users:', error);
  } finally {
    await pool.end();
  }
}

checkUsers();