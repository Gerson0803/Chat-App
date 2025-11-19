import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

// Create a new pool using the DATABASE_URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    console.log('Login attempt with email:', email);

    // Validate input
    if (!email || !password) {
      console.log('Missing email or password');
      return NextResponse.json(
        { message: 'Email y contraseña son requeridos' },
        { status: 400 }
      );
    }

    // Get a client from the pool
    const client = await pool.connect();

    try {
      // Query the database for the user
      console.log('Querying database for user with email:', email);
      const result = await client.query(
        'SELECT id, email, password FROM users WHERE email = $1',
        [email]
      );

      console.log('Database query result:', result.rows);

      // Check if user exists
      if (result.rows.length === 0) {
        console.log('No user found with email:', email);
        return NextResponse.json(
          { message: 'Credenciales inválidas' },
          { status: 401 }
        );
      }

      const user = result.rows[0];
      console.log('User found:', user);

      // Check if password field exists
      if (!user.password) {
        console.log('User has no password field');
        return NextResponse.json(
          { message: 'Credenciales inválidas' },
          { status: 401 }
        );
      }

      let isPasswordValid = false;

      // Check if the stored password looks like a bcrypt hash (starts with $2b$ or $2a$)
      if (user.password.startsWith('$2b$') || user.password.startsWith('$2a$')) {
        // It's a bcrypt hash, use bcrypt.compare
        console.log('Comparing passwords with bcrypt...');
        isPasswordValid = await bcrypt.compare(password, user.password);
      } else {
        // It's a plain text password, do direct comparison
        console.log('Comparing passwords directly (plain text)...');
        isPasswordValid = password === user.password;
      }

      console.log('Password valid:', isPasswordValid);

      if (!isPasswordValid) {
        return NextResponse.json(
          { message: 'Credenciales inválidas' },
          { status: 401 }
        );
      }

      // Set authentication cookie
      const response = NextResponse.json({
        message: 'Inicio de sesión exitoso',
        user: { id: user.id, email: user.email },
      });
      
      // Set a simple auth token cookie (in a real app, you'd use a more secure JWT)
      const cookieValue = `user-${user.id}`;
      console.log('Setting auth-token cookie:', cookieValue);
      
      // Set cookie with proper domain and path
      const domain = process.env.NODE_ENV === 'production' 
        ? '.yourdomain.com' // Replace with your actual domain
        : 'localhost';
        
      response.cookies.set('auth-token', cookieValue, {
        httpOnly: false, // Make cookie accessible to JavaScript
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24, // 24 hours
        path: '/',
        sameSite: 'lax',
        domain: domain,
        // Add domain only in production to avoid issues with localhost
        ...(process.env.NODE_ENV === 'production' && { domain: domain })
      });
      
      // Also set a response header to help with debugging
      response.headers.set('X-Auth-Status', 'authenticated');

      return response;
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error('Error en el inicio de sesión:', error);
    return NextResponse.json(
      { message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}