import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function POST(request: Request) {
  try {
    const { email, password, username } = await request.json();

    console.log('Registration attempt with email:', email);

    // Validate input
    if (!email || !password || !username) {
      console.log('Missing email, password, or username');
      return NextResponse.json(
        { message: 'Email, nombre de usuario y contraseña son requeridos' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log('Invalid email format');
      return NextResponse.json(
        { message: 'Formato de email inválido' },
        { status: 400 }
      );
    }

    // Validate password strength (at least 6 characters)
    if (password.length < 6) {
      console.log('Password too short');
      return NextResponse.json(
        { message: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      );
    }

    // Get a client from the pool
    const client = await pool.connect();

    try {
      // Check if user already exists (by email or username)
      console.log('Checking if user already exists with email or username:', email, username);
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1 OR username = $2',
        [email, username]
      );

      if (existingUser.rows.length > 0) {
        console.log('User already exists with email or username:', email, username);
        return NextResponse.json(
          { message: 'Ya existe una cuenta con este email o nombre de usuario' },
          { status: 409 }
        );
      }

      // Hash the password
      const hashedPassword = await bcrypt.hash(password, 10);
      console.log('Password hashed successfully');

      // Insert new user
      console.log('Inserting new user with email and username:', email, username);
      const result = await client.query(
        'INSERT INTO users (email, password, username) VALUES ($1, $2, $3) RETURNING id, email, username',
        [email, hashedPassword, username]
      );

      const newUser = result.rows[0];
      console.log('New user created:', newUser);

      return NextResponse.json({
        message: 'Registro exitoso',
        user: { id: newUser.id, email: newUser.email, username: newUser.username },
      }, { status: 201 });
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error('Error en el registro:', error);
    return NextResponse.json(
      { message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}