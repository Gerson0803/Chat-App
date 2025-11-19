import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

interface MessageWithUser {
  id: number;
  content: string;
  role: string;
  createdAt: Date;
  conversationId: number;
  userId: number | null;
  userName: string | null;
  userEmail: string | null;
}

export const runtime = 'nodejs';

// Helper function to extract user ID from cookies
function extractUserIdFromCookies(cookies: string): number | null {
  // More robust cookie parsing
  const cookieArray = cookies.split(';').reduce((acc, cookie) => {
    const [name, value] = cookie.trim().split('=');
    if (name && value) {
      acc[name.trim()] = value.trim();
    }
    return acc;
  }, {} as Record<string, string>);
  
  console.log('Parsed cookies:', cookieArray);
  
  const authToken = cookieArray['auth-token'];
  
  if (authToken && authToken.startsWith('user-')) {
    const userId = parseInt(authToken.replace('user-', ''), 10);
    console.log('Extracted userId from auth-token:', userId);
    return userId;
  }
  
  return null;
}

// GET /api/conversations/:id/messages - Get all messages for a specific conversation
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const conversationId = parseInt(params.id, 10);
    
    // Extract user ID from auth token cookie
    const cookies = req.headers.get('cookie') || '';
    console.log('Raw cookies header:', cookies);
    let userId = extractUserIdFromCookies(cookies);
    
    // Log for debugging
    console.log('Fetching messages for conversationId:', conversationId, 'userId:', userId);
    
    // Fetch all messages for the conversation using raw query to avoid type issues
    const messages = await prisma.$queryRaw<MessageWithUser[]>`
      SELECT 
        m.id, 
        m.content, 
        m.role, 
        m.created_at as "createdAt", 
        m.conversation_id as "conversationId", 
        m.user_id as "userId",
        u.id as "userId",
        u.username as "userName",
        u.email as "userEmail"
      FROM messages m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.conversation_id = ${conversationId}
      ORDER BY m.created_at ASC
    `;
    
    console.log(`Found ${messages.length} messages for conversation ${conversationId}`);
    
    console.log('Raw messages from database:', JSON.stringify(messages, null, 2));
    
    if (messages.length === 0) {
      console.log('No messages found for conversation:', conversationId);
      // Check if conversation exists
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId }
      });
      console.log('Conversation exists:', conversation !== null);
    }
    
    // Format messages for the frontend
    const formattedMessages = messages.map((msg) => {
      // Asegurarse de que el rol tenga un valor por defecto
      const role = msg.role || 'assistant';
      
      // Asegurarse de que el usuario tenga los campos necesarios
      const userData = msg.userId ? {
        id: msg.userId,
        name: msg.userName || 'Usuario',
        email: msg.userEmail || ''
      } : {
        id: 0,
        name: 'Sistema',
        email: ''
      };
      
      return {
        id: msg.id.toString(),
        role: role,
        content: msg.content,
        userId: msg.userId,
        user: userData
      };
    });
    
    console.log('Formatted messages:', JSON.stringify(formattedMessages, null, 2));
    
    return new Response(JSON.stringify(formattedMessages), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch conversation messages' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}