const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function updateUserPassword() {
  try {
    console.log('Updating user password...');
    
    const email = 'gersonzambranoeg@gmail.com';
    const plainPassword = '3108180094';
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    
    // Update the user's password
    const user = await prisma.user.update({
      where: {
        email: email.toLowerCase(),
      },
      data: {
        password: hashedPassword, // Store the hashed password
      },
    });
    
    console.log('User password updated successfully:');
    console.log('ID:', user.id);
    console.log('Email:', user.email);
    console.log('Username:', user.username);
    
    console.log('\nThe password is now properly hashed in the database.');
  } catch (error) {
    console.error('Error updating user password:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateUserPassword();