import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    console.log('Creating test user...');

    const email = 'test@example.com';
    const username = 'testuser';
    const plainPassword = 'testpassword';

    // Hash the password
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    // Create the user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        username,
        password: hashedPassword,
      },
    });

    console.log('Test user created successfully:');
    console.log('Email:', user.email);
    console.log('Username:', user.username);
    console.log('Password (hashed):', user.password);

    console.log('\nYou can now log in with:');
    console.log('Email:', email);
    console.log('Password:', plainPassword);
  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();