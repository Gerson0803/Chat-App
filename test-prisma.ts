import { prisma } from './src/lib/prisma';

async function testPrisma() {
  // Test if conversation model exists
  const conversations = await prisma.conversation.findMany();
  console.log('Conversations:', conversations);
  
  // Test if message model exists
  const messages = await prisma.message.findMany();
  console.log('Messages:', messages);
}

testPrisma().catch(console.error);