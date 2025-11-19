const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testDatabaseConnection() {
  try {
    console.log('Testing database connection...');
    
    // Test connection by counting messages
    const messageCount = await prisma.message.count();
    console.log(`Connected successfully! Found ${messageCount} messages in the database.`);
    
    // Test creating a test message
    console.log('Creating a test message...');
    const testMessage = await prisma.message.create({
      data: {
        content: 'Test message from database test script',
        userId: 3, // Use your user ID
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
    
    console.log('Created test message:', testMessage);
    
    // Clean up - delete the test message
    await prisma.message.delete({
      where: { id: testMessage.id }
    });
    
    console.log('Test message deleted successfully');
    
  } catch (error) {
    console.error('Database test error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();