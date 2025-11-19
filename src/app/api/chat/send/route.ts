import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

// Add a small comment to force TypeScript to recheck the file
export const runtime = 'nodejs'; // SSE estable

// Function to generate a meaningful title based on the current date and time
async function generateConversationTitle(): Promise<string> {
  const now = new Date();
  const date = now.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const time = now.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  
  return `Conversación ${date} ${time}`;
}

export async function POST(req: NextRequest) {
  const { message, settings, userId, conversationId: conversationIdParam, model } = await req.json();
  const conversationId = conversationIdParam; // Ensure consistent naming
  
  console.log('Received request with:', { message, settings, userId, conversationId, model });

  // If no conversationId provided, create a new conversation
  let convId = conversationId;
  let isNewConversation = false;
  
  if (!convId && userId) {
    try {
      // Generate a title based on the first message
      const title = message.length > 30 ? 
        message.substring(0, 30) + '...' : 
        message || 'Nueva conversación';
        
      const conversation = await prisma.conversation.create({
        data: {
          userId: userId,
          title: title,
          updatedAt: new Date() // Set updatedAt to current time
        },
        select: {
          id: true
        }
      });
      
      convId = conversation.id;
      isNewConversation = true;
      console.log('Created new conversation with ID:', convId, 'and title:', title);
      
    } catch (error) {
      console.error('Error creating conversation:', error);
      return new Response(JSON.stringify({ error: 'Failed to create conversation' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } else if (convId && userId) {
    // Actualizar la conversación para que Prisma actualice automáticamente el timestamp
    try {
      await prisma.conversation.update({
        where: { id: convId },
        data: {} // Actualización vacía para que Prisma actualice el updatedAt
      });
    } catch (error) {
      console.error('Error updating conversation:', error);
    }
  }

  // Save user message to database (only if userId is provided)
  if (userId && message.trim()) {
    try {
      // Ensure convId is a number
      const numericConvId = typeof convId === 'string' ? parseInt(convId, 10) : convId;
      const numericUserId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
      
      console.log('Saving user message to database:', { 
        userId: numericUserId, 
        message, 
        conversationId: numericConvId,
        types: {
          userIdType: typeof userId,
          convIdType: typeof convId,
          numericUserIdType: typeof numericUserId,
          numericConvIdType: typeof numericConvId
        }
      });
      
      // Use Prisma ORM instead of raw query for better type safety
      const now = new Date();
      console.log('Creating message with data:', {
        content: message,
        role: 'user',
        userId: numericUserId,
        conversationId: numericConvId,
        createdAt: now
      });
      
      const createdMessage = await prisma.message.create({
        data: {
          content: message,
          role: 'user',
          userId: numericUserId,
          conversationId: numericConvId
          // createdAt y updatedAt se establecen automáticamente por la base de datos
        }
      });
      
      console.log('User message saved successfully:', createdMessage);
      
      // Actualizar la conversación para que Prisma actualice automáticamente el timestamp
      await prisma.conversation.update({
        where: { id: numericConvId },
        data: {} // Actualización vacía para que Prisma actualice el updatedAt
      });
      
    } catch (error) {
      console.error('Error saving user message to database:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          stack: error.stack,
          name: error.name
        });
      }
      // Continue processing even if database save fails
    }
  } else {
    console.log('Not saving user message - userId:', userId, 'message length:', message.trim().length);
  }

  // Only call the webhook if there's actually a message to send
  if (!message.trim()) {
    // Return an empty response if there's no message
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const push = (obj: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        push({type:'complete', data:{ok:true}});
        controller.close();
      }
    });
    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }});
  }

  // Handle Python model differently - call the Python backend directly
  if (model === 'python') {
    // For Python model, we need to call the Python backend directly
    const pythonBackendUrl = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';
    
    console.log('Using Python backend URL:', pythonBackendUrl);
    
    // First, we need to create a chatbot if one doesn't exist
    // For simplicity, we'll use a fixed chatbot ID for now
    const chatbotId = process.env.DEFAULT_PYTHON_CHATBOT_ID || 'default-chatbot';
    
    try {
      const res = await fetch(`${pythonBackendUrl}/ask_chatbot/${chatbotId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: message
        })
      });

      if (!res.ok) {
        const text = await res.text();
        return new Response(`data: ${JSON.stringify({type:'error',data:{message:text}})}\n\n`, {
          headers: {'Content-Type':'text/event-stream'}
        });
      }

      const data = await res.json();
      
      // Save assistant message to database (only if userId is provided)
      if (userId && data.answer) {
        try {
          console.log('Saving assistant message to database:', { userId, content: data.answer, conversationId: convId });
          // Ensure convId is a number
          const numericConvId = typeof convId === 'string' ? parseInt(convId, 10) : convId;
          const numericUserId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
          
          console.log('Saving assistant message to database:', { 
            userId: numericUserId, 
            content: data.answer, 
            conversationId: numericConvId 
          });
          
          // Use Prisma ORM instead of raw query for better type safety
          const now = new Date();
          const createdMessage = await prisma.message.create({
            data: {
              content: data.answer,
              role: 'assistant',
              userId: numericUserId,
              conversationId: numericConvId
              // createdAt y updatedAt se establecen automáticamente
            }
          });
          
          console.log('Assistant message saved successfully:', createdMessage);
          console.log('Assistant message saved successfully with role=assistant');
          
          // If this is a new conversation, update the title based on the current date and time
          if (isNewConversation) {
            try {
              const newTitle = await generateConversationTitle();
              await prisma.conversation.update({
                where: { id: convId },
                data: { title: newTitle }
              });
              console.log('Updated conversation title to:', newTitle);
            } catch (error) {
              console.error('Error updating conversation title:', error);
            }
          }
        } catch (error) {
          console.error('Error saving assistant message to database:', error);
          // Continue processing even if database save fails
        }
      } else {
        console.log('Not saving assistant message - userId:', userId, 'answer exists:', !!data.answer);
      }
      
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const push = (obj: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
          // trocear output
          const chunks = data.answer.match(/[\s\S]{1,750}/g) ?? [];
          for (const c of chunks) push({type:'message', data:{content:c}});
          push({type:'complete', data:{ok:true}});
          controller.close();
        }
      });

      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }});
    } catch (error) {
      console.error('Error calling Python backend:', error);
      return new Response(`data: ${JSON.stringify({type:'error',data:{message:'Error calling Python backend'}})}\n\n`, {
        headers: {'Content-Type':'text/event-stream'}
      });
    }
  }

  // Determine which webhook URL to use based on the selected model
  let n8nWebhookUrl: string;
  if (model === 'gemini') {
    // Use Gemini webhook URL
    n8nWebhookUrl = process.env.GEMINI_WEBHOOK_URL || 
      'https://sswebhookss.gersonzambrano.website/webhook/e26fc1da-1f0b-4391-9e8b-19736d89b924-gemini';
  } else {
    // Default to OpenAI webhook URL
    n8nWebhookUrl = process.env.N8N_WEBHOOK_URL || 
      'https://sswebhookss.gersonzambrano.website/webhook/92dbab27-3596-405b-a5bf-d8ad1491777e';
  }

  console.log('Using webhook URL for model', model, ':', n8nWebhookUrl);

  const res = await fetch(n8nWebhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.N8N_API_KEY ? { Authorization: `Bearer ${process.env.N8N_API_KEY}` } : {})
    },
    body: JSON.stringify({
      chatInput: message,
      topK: settings?.topK ?? 5,
      temperature: settings?.temperature ?? 0.7
    })
  });

  if (!res.ok) {
    const text = await res.text();
    return new Response(`data: ${JSON.stringify({type:'error',data:{message:text}})}\n\n`, {
      headers: {'Content-Type':'text/event-stream'}
    });
  }

  const data = await res.json(); // bloque: { output, sources?, usage? }
  
  // Save assistant message to database (only if userId is provided)
  if (userId && data.output) {
    try {
      console.log('Saving assistant message to database:', { userId, content: data.output, conversationId: convId });
      // Ensure convId is a number
      const numericConvId = typeof convId === 'string' ? parseInt(convId, 10) : convId;
      const numericUserId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
      
      console.log('Saving assistant message to database (webhook):', { 
        userId: numericUserId, 
        content: data.output, 
        conversationId: numericConvId 
      });
      
      const now = new Date();
      console.log('Saving assistant message to database:', { 
        userId: numericUserId, 
        content: data.output, 
        conversationId: numericConvId 
      });
      
      const createdMessage = await prisma.message.create({
        data: {
          content: data.output,
          role: 'assistant',
          userId: numericUserId,
          conversationId: numericConvId
          // createdAt y updatedAt se establecen automáticamente
        }
      });
      
      console.log('Assistant message saved successfully (webhook):', createdMessage);
      console.log('Assistant message saved successfully with role=assistant');
      
      // If this is a new conversation, update the title based on the current date and time
      if (isNewConversation) {
        try {
          const newTitle = await generateConversationTitle();
          await prisma.conversation.update({
            where: { id: convId },
            data: { title: newTitle }
          });
          console.log('Updated conversation title to:', newTitle);
        } catch (error) {
          console.error('Error updating conversation title:', error);
        }
      }
    } catch (error) {
      console.error('Error saving assistant message to database:', error);
      // Continue processing even if database save fails
    }
  } else {
    console.log('Not saving assistant message - userId:', userId, 'output exists:', !!data.output);
  }
  
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const push = (obj: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      // trocear output
      const chunks = data.output.match(/[\s\S]{1,750}/g) ?? [];
      for (const c of chunks) push({type:'message', data:{content:c}});
      if (data.sources) push({type:'sources', data:{sources:data.sources}});
      if (data.usage) push({type:'usage', data:{usage:data.usage}});
      push({type:'complete', data:{ok:true}});
      controller.close();
    }
  });

  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }});
}