import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'host.docker.internal', // Esto permite que el contenedor acceda al host
  database: 'midatabase',
  password: 'a3f9c8d4e7b2a1c5f6d8e9b0c4a7d6e3',
  port: 5432,
});

export async function getUserByEmail(email: string) {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  } finally {
    client.release();
  }
}

export async function createUser(username: string, email: string) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'INSERT INTO users (username, email) VALUES ($1, $2) RETURNING *',
      [username, email]
    );
    return result.rows[0];
  } finally {
    client.release();
  }
}

export async function createConversation(userId: number, message: string) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'INSERT INTO conversations (user_id, message) VALUES ($1, $2) RETURNING *',
      [userId, message]
    );
    return result.rows[0];
  } finally {
    client.release();
  }
}

export async function getUserConversations(userId: number) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT * FROM conversations WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  } finally {
    client.release();
  }
}
