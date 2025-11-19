import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function setupDatabase() {
  try {
    console.log('Setting up database...');

    // Check if the user table exists by trying to count users
    try {
      const userCount = await prisma.user.count();
      console.log(`Found ${userCount} users in the database.`);
      
      // If no users exist, create a test user
      if (userCount === 0) {
        console.log('Creating a test user...');
        
        // Hash the password
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        // Create the test user
        const testUser = await prisma.user.create({
          data: {
            username: 'testuser',
            email: 'test@example.com',
            password: hashedPassword,
            created_at: new Date()
          }
        });
        
        console.log('Created test user:', testUser);
        console.log('Test user credentials:');
        console.log('Email: test@example.com');
        console.log('Password: password123');
      } else {
        console.log('Users already exist in the database. Skipping test user creation.');
      }
    } catch (error) {
      console.error('Error checking users table:', error);
      console.log('Attempting to create users table...');
      
      // If we get an error, it might be because the table doesn't exist
      // In a real scenario, you would run Prisma migrations
      console.log('Please run Prisma migrations to set up the database schema:');
      console.log('npx prisma migrate dev --name init');
    }
  } catch (error) {
    console.error('Database setup error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupDatabase();