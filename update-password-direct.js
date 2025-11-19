const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updatePassword() {
  try {
    console.log('Updating user password...');
    
    const email = 'gersonzambranoeg@gmail.com';
    const plainPassword = '3108180094';
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    
    // Get a client from the pool
    const client = await pool.connect();
    
    try {
      // Update the user's password
      const result = await client.query(
        'UPDATE users SET password = $1 WHERE email = $2 RETURNING id, email, username',
        [hashedPassword, email]
      );
      
      if (result.rows.length > 0) {
        console.log('User password updated successfully:');
        console.log(result.rows[0]);
      } else {
        console.log('No user found with email:', email);
      }
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error('Error updating user password:', error);
  } finally {
    await pool.end();
  }
}

updatePassword();