const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createUser() {
  try {
    console.log('Creating test user...');
    
    const email = 'gersonzambranoeg@gmail.com';
    const username = 'gerson';
    const plainPassword = '3108180094';
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    
    // Create the user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        username,
        password: hashedPassword, // Store the hashed password
      },
    });
    
    console.log('Test user created successfully:');
    console.log('ID:', user.id);
    console.log('Email:', user.email);
    console.log('Username:', user.username);
    
    console.log('\nYou can now log in with:');
    console.log('Email:', email);
    console.log('Password:', plainPassword);
  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createUser();