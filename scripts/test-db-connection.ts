import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('Testing database connection...');
    
    // Test connection by counting users
    const userCount = await prisma.user.count();
    console.log(`Connected successfully! Found ${userCount} users in the database.`);
    
    // Try to find a specific user (if exists)
    const users = await prisma.user.findMany({
      take: 5, // Limit to 5 users
      select: {
        id: true,
        email: true,
        username: true,
        created_at: true
      }
    });
    
    console.log('Sample users:', users);
    
    // Test creating a test user (if no users exist)
    if (userCount === 0) {
      console.log('No users found. Creating a test user...');
      const testUser = await prisma.user.create({
        data: {
          email: 'test@example.com',
          username: 'testuser',
          password: 'testpassword', // In a real app, this should be hashed
          created_at: new Date()
        }
      });
      console.log('Created test user:', testUser);
    }
  } catch (error) {
    console.error('Database connection error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();