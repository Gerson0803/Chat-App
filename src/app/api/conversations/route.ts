import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { JWT } from 'next-auth/jwt';

export const runtime = 'nodejs';

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface Session {
  user: SessionUser;
  expires: string;
  email?: string;
}

// Helper function to extract user ID from cookies
async function extractUserIdFromCookies(cookies: string): Promise<number | null> {
  try {
    if (!cookies) return null;
    
    // Parse cookies into an object
    const cookieArray = cookies.split(';').reduce((acc, cookie) => {
      const [name, value] = cookie.trim().split('=');
      if (name && value) {
        acc[name.trim()] = decodeURIComponent(value.trim());
      }
      return acc;
    }, {} as Record<string, string>);
    
    console.log('Parsed cookies:', cookieArray);
    
    // Check for NextAuth session token
    const sessionToken = cookieArray['__Secure-next-auth.session-token'] || 
                        cookieArray['next-auth.session-token'];
    
    if (sessionToken) {
      try {
        // Get the session from the token using NextAuth's jwt.decode
        const { getToken } = await import('next-auth/jwt');
        const secret = process.env.NEXTAUTH_SECRET;
        
        if (!secret) {
          console.error('NEXTAUTH_SECRET is not set');
          return null;
        }
        
        // Get the session token
        const token = await getToken({ 
          req: { 
            cookies: { 
              '__Secure-next-auth.session-token': sessionToken,
              'next-auth.session-token': sessionToken
            } 
          } as any,
          secret
        }) as JWT & { email?: string; user?: { email?: string } };
        
        if (!token) {
          console.log('No token found in session');
          return null;
        }
        
        const userEmail = token.email || token.user?.email;
        
        if (!userEmail) {
          console.log('No email found in session');
          return null;
        }
        
        // Get user from database using email
        const user = await prisma.$queryRaw`
          SELECT id FROM users WHERE email = ${userEmail} LIMIT 1
        ` as any[];
        
        if (user && user[0]?.id) {
          console.log('Found user in database with ID:', user[0].id);
          return parseInt(user[0].id, 10);
        }
        
        return null;
      } catch (error) {
        console.error('Error extracting user ID:', error);
        return null;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error extracting user ID from cookies:', error);
    return null;
  }
}

// GET /api/conversations - Get all conversations for a user
export async function GET(req: NextRequest) {
  try {
    // Extract user ID from auth token cookie
    const cookies = req.headers.get('cookie') || '';
    console.log('Raw cookies header:', cookies);
    let userId = await extractUserIdFromCookies(cookies);
    
    // Log for debugging
    console.log('Fetching conversations for userId:', userId);
    
    // Fallback for testing - but only use if no userId found
    if (!userId) {
      console.log('No userId found, user not authenticated');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Fetch conversations for the user
    const conversations = await prisma.conversation.findMany({
      where: {
        userId: userId
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        messages: {
          take: 1,
          orderBy: {
            createdAt: 'asc' // Get the first message
          }
        }
      }
    });
    
    console.log('Found conversations:', conversations);
    
    // Format conversations for the frontend
    const formattedConversations = conversations.map((conv: any) => ({
      id: conv.id,
      title: conv.title && conv.title !== 'Nueva conversación' 
        ? conv.title 
        : (conv.messages[0]?.content.substring(0, 30) + (conv.messages[0]?.content.length > 30 ? '...' : '')) || 'Nueva conversación',
      createdAt: conv.createdAt
    }));
    
    return new Response(JSON.stringify(formattedConversations), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch conversations' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// POST /api/conversations - Create a new conversation
export async function POST(req: NextRequest) {
  try {
    const { title } = await req.json();
    
    // Extract user ID from auth token cookie
    const cookies = req.headers.get('cookie') || '';
    const userId = await extractUserIdFromCookies(cookies);
    
    if (!userId) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Create new conversation
    const conversation = await prisma.conversation.create({
      data: {
        title: title || null,
        userId: userId
      }
    });
    
    // Return the formatted conversation
    const formattedConversation = {
      id: conversation.id,
      title: conversation.title || 'Nueva conversación',
      createdAt: conversation.createdAt
    };
    
    return new Response(JSON.stringify(formattedConversation), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    return new Response(JSON.stringify({ error: 'Failed to create conversation' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// DELETE /api/conversations/:id - Delete a conversation
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const conversationId = parseInt(params.id, 10);
    
    // Extract user ID from auth token cookie
    const cookies = req.headers.get('cookie') || '';
    const userId = await extractUserIdFromCookies(cookies);
    
    if (!userId) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Delete conversation (will cascade delete messages)
    await prisma.conversation.delete({
      where: {
        id: conversationId,
        userId: userId
      }
    });
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error deleting conversation:', error);
    return new Response(JSON.stringify({ error: 'Failed to delete conversation' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}