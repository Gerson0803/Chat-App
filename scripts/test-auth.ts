import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function testAuth() {
  try {
    console.log('Testing database connection...');
    
    // Test database connection
    const users = await prisma.user.findMany({ take: 1 });
    console.log('Database connection successful');
    
    // Test user lookup
    const testEmail = 'test@example.com';
    console.log(`Looking up user with email: ${testEmail}`);
    
    const user = await prisma.user.findUnique({
      where: { email: testEmail.toLowerCase() },
    });
    
    if (!user) {
      console.log('User not found - this is expected for test email');
    } else {
      console.log('User found:', user.email);
      
      // Test password verification if user has password
      if (user.password) {
        const isPasswordValid = await bcrypt.compare('testpassword', user.password);
        console.log('Password valid:', isPasswordValid);
      }
    }
    
    console.log('Auth test completed successfully');
  } catch (error) {
    console.error('Auth test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testAuth();