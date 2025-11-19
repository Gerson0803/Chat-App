'use client';

import { useTranslations } from 'next-intl';
import { useState, useRef, useEffect, InputHTMLAttributes, useCallback } from 'react';

// Extend the input attributes to include webkitdirectory
type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  webkitdirectory?: string;
};
import { getSession, useSession } from 'next-auth/react';
import { ArrowPathIcon, PlusIcon, EllipsisVerticalIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

// Define types locally since we're having issues with the @/types/chat import
type MessageSource = {
  url: string;
  title: string;
  snippet?: string;
};

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources?: MessageSource[];
};

type Conversation = {
  id: number;
  title: string;
  createdAt: Date;
};

// Moved to @/types/chat.ts

export default function ChatPage() {
  const t = useTranslations('chat');
  
  // Initialize state with proper types
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [sources, setSources] = useState<MessageSource[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [isFolderUploadSupported, setIsFolderUploadSupported] = useState(false);
  const [selectedModel, setSelectedModel] = useState<'openai' | 'gemini' | 'python'>('python');
  const [currentChatbotId, setCurrentChatbotId] = useState<string | null>(null);
  const [uploadingMessageId, setUploadingMessageId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const statusCheckInterval = useRef<NodeJS.Timeout | null>(null);
  
  // Obtener la sesión del usuario
  const { data: session } = useSession();
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  
  // Check if folder upload is supported
  useEffect(() => {
    setIsFolderUploadSupported('webkitdirectory' in HTMLInputElement.prototype);
  }, []);

  // Handle file and folder selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFiles(e.target.files);
    }
  };

  // Trigger file input click
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Trigger folder input click
  const triggerFolderInput = () => {
    folderInputRef.current?.click();
  };

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [inputValue]);

  // Fetch conversations
  const fetchConversations = useCallback(async () => {
    try {
      console.log('Fetching conversations...');
      const response = await fetch('/api/conversations', {
        credentials: 'include', // Include cookies
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched conversations:', data);
        setConversations(data);
        
        // If we have conversations but no active one, select the most recent one
        if (data.length > 0 && !currentConversationId) {
          setCurrentConversationId(data[0].id);
          // Load messages for this conversation
          fetchMessages(data[0].id);
        }
      } else {
        console.error('Failed to fetch conversations:', await response.text());
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  }, [currentConversationId]);

  // Initial fetch of conversations
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);
  
  // Fetch messages for a conversation
  const fetchMessages = async (conversationId: number) => {
    try {
      console.log('Fetching messages for conversation:', conversationId);
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        credentials: 'include', // Include cookies
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      if (response.ok) {
        const messages = await response.json();
        console.log('Fetched messages for conversation', conversationId, ':', messages);
        
        // Format messages to match the expected type
        const formattedMessages = messages.map((msg: any) => ({
          id: msg.id.toString(),
          role: msg.role || 'assistant',
          content: msg.content,
          sources: msg.sources || []
        }));
        
        setMessages(formattedMessages);
      } else {
        console.error('Failed to fetch messages:', await response.text());
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };
  
  // Handle conversation selection
  const handleConversationSelect = (conversationId: number) => {
    console.log('Selected conversation:', conversationId);
    setCurrentConversationId(conversationId);
    fetchMessages(conversationId);
  };
  
  // Handle deleting a conversation
  const handleDeleteConversation = async (conversationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const response = await fetch(`/api/conversations/${conversationId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Error al eliminar la conversación');
      }

      // Remove the conversation from the list
      setConversations(prev => prev.filter(conv => conv.id !== conversationId));
      
      // If the deleted conversation was the current one, clear the messages
      if (currentConversationId === conversationId) {
        setMessages([]);
        setCurrentConversationId(null);
      }
      
      // Show success message
      setMessages(prev => [...prev, {
        id: `success-${Date.now()}`,
        role: 'system' as const,
        content: '✅ Conversación eliminada correctamente',
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      console.error('Error deleting conversation:', error);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'system' as const,
        content: '❌ No se pudo eliminar la conversación. Inténtalo de nuevo.',
        timestamp: new Date().toISOString()
      }]);
    } finally {
      // Close the menu
      setMenuOpenId(null);
    }
  };

  // Handle clicks outside the menu to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpenId(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Create a new conversation (server-side)
  const handleCreateConversation = async () => {
    try {
      console.log('Creating new conversation...');
      // Format the current date as DD/MM/YYYY
      const now = new Date();
      const formattedDate = now.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: `Conversación ${formattedDate}`,
          userId: 2 // This should be the actual user ID
        })
      });
      
      if (response.ok) {
        const newConversation = await response.json();
        console.log('Created new conversation:', newConversation);
        
        // Add the new conversation to the list and select it
        setConversations(prev => [newConversation, ...prev]);
        setCurrentConversationId(newConversation.id);
        setCurrentChatbotId(null); // Reset chatbot ID when creating a new conversation
        setMessages([]);
      } else {
        console.error('Failed to create conversation:', await response.text());
      }
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const handleSend = async () => {
    if ((!inputValue.trim() && !selectedFiles) || isLoading) return;

    // Extract user ID from either NextAuth session or auth token cookie
    let userId: number | null = null;
    
    try {
      // First, try to get user ID from NextAuth session (for Google OAuth users)
      const session = await getSession();
      
      if (session?.user?.id) {
        userId = parseInt(session.user.id, 10);
        console.log('User ID from NextAuth session:', userId);
      } else {
        // Fallback to auth token cookie (for email/password users)
        const cookies = document.cookie.split('; ').reduce((acc, cookie) => {
          const [name, value] = cookie.split('=');
          acc[name] = value;
          return acc;
        }, {} as Record<string, string>);
        
        console.log('All cookies:', cookies);
        
        const authToken = cookies['auth-token'];
        console.log('Auth token cookie:', authToken);
        
        if (authToken) {
          console.log('Token value:', authToken);
          if (authToken.startsWith('user-')) {
            userId = parseInt(authToken.replace('user-', ''), 10);
            console.log('Extracted user ID from cookie:', userId);
          }
        }
      }
    } catch (error) {
      console.error('Error getting user session:', error);
      // Fallback to auth token cookie if session check fails
      const cookies = document.cookie.split('; ').reduce((acc, cookie) => {
        const [name, value] = cookie.split('=');
        acc[name] = value;
        return acc;
      }, {} as Record<string, string>);
      
      const authToken = cookies['auth-token'];
      if (authToken && authToken.startsWith('user-')) {
        userId = parseInt(authToken.replace('user-', ''), 10);
      }
    }

    console.log('Final userId:', userId);

    // If no conversation is selected, create a new one
    if (!currentConversationId) {
      console.log('No conversation selected, creating a new one...');
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: 'Nueva conversación',
          userId: userId
        })
      });
      
      if (response.ok) {
        const newConversation = await response.json();
        console.log('Created new conversation:', newConversation);
        setConversations(prev => [newConversation, ...prev]);
        setCurrentConversationId(newConversation.id);
      } else {
        console.error('Failed to create conversation:', await response.text());
        return;
      }
    }

    // Handle file upload if files are selected
    if (selectedFiles) {
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: `Archivos adjuntos: ${Array.from(selectedFiles).map((f: File) => f.name).join(', ')}`
      };

      setMessages(prev => [...prev, userMessage]);
      
      // Upload files to webhook
      await uploadFilesToWebhook(selectedFiles);
      
      setSelectedFiles(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // If there's no text message, we're done
      if (!inputValue.trim()) {
        setIsLoading(false);
        return;
      }
    }

    // Delete conversation handler
    const handleDeleteConversation = async (conversationId: number, e: React.MouseEvent) => {
      e.stopPropagation();
      if (!confirm('¿Estás seguro de que quieres eliminar esta conversación?')) {
        return;
      }

      try {
        const response = await fetch(`/api/conversations/${conversationId}`, {
          method: 'DELETE',
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('Error al eliminar la conversación');
        }

        // Remove the conversation from the list
        setConversations(prev => prev.filter(conv => conv.id !== conversationId));
        
        // If the deleted conversation was the current one, clear the messages
        if (currentConversationId === conversationId) {
          setMessages([]);
          setCurrentConversationId(null);
        }
        
        // Close the menu
        setMenuOpenId(null);
      } catch (error) {
        console.error('Error deleting conversation:', error);
        alert('No se pudo eliminar la conversación');
      }
    }

    // Handle text message if present
    if (inputValue.trim()) {
  const userMessage: Message = {
    id: `user-${Date.now()}`,
    role: 'user',
    content: inputValue,
    timestamp: new Date().toISOString()
  };

  // Guardar el mensaje del usuario en la base de datos
  if (currentConversationId) {
    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: inputValue,
          role: 'user',
          conversationId: currentConversationId,
          userId: session?.user?.id || null
        }),
      });
    } catch (error) {
      console.error('Error al guardar el mensaje del usuario:', error);
    }
  }

  setMessages(prev => [...prev, userMessage]);
  
  // For Python model, handle the question differently
  if (selectedModel === 'python') {
    // Always use the fixed chatbot ID
    const chatbotId = 'default_chatbot';
    
    // Check if we have a chatbot ID and it's not processing files
    if (!currentChatbotId || isProcessingFiles) {
      const errorMessage = {
        id: `error-${Date.now()}`,
        role: 'system' as const,
        content: '❌ Por favor, sube un archivo PDF primero para comenzar a hacer preguntas.',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }
    
    try {
      console.log('Enviando pregunta al backend...');
      
      // Send the question to the Python backend
      const response = await fetch('http://localhost:5000/ask_chatbot/default_chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: inputValue,
          chatbot_id: currentChatbotId
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al enviar la pregunta al servidor');
      }
      
      const data = await response.json();
      const assistantResponse = data.answer || data.response || 'Lo siento, no pude generar una respuesta.';
      
      // Guardar la respuesta del asistente en la base de datos
      if (currentConversationId) {
        try {
          await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: assistantResponse,
              role: 'assistant',
              conversationId: currentConversationId,
              userId: null // o el ID del sistema/chatbot si lo tienes
            }),
          });
        } catch (error) {
          console.error('Error al guardar la respuesta del asistente:', error);
        }
      }
      
      // Add the assistant's response to the messages
      setMessages(prev => [...prev, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: assistantResponse,
        timestamp: new Date().toISOString()
      }]);
      
      // Clear the input
      setInputValue('');
        } catch (error) {
          console.error('Error asking question to Python backend:', error);
          setMessages(prev => [...prev, {
            id: Date.now().toString() + '-error',
            role: 'system',
            content: '❌ Error al obtener respuesta del chatbot. Por favor, inténtalo de nuevo.'
          }]);
        } finally {
          setIsLoading(false);
        }
        
        return;
      }
    }

    const userMessage = inputValue.trim();
    if (!userMessage) return;
    
    setInputValue('');
    setIsLoading(true);
    setSources([]);

    try {
      // Create the request body
      const requestBody = {
        message: userMessage,
        conversationId: currentConversationId,
        settings: { topK: 5, temperature: 0.7 },
        userId: userId,
        model: selectedModel
      };
      
      console.log('Sending request with body:', requestBody);

      // For SSE with POST, we need to use a different approach
      // We'll create a regular fetch request and process the streaming response
      const response = await fetch('/api/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      let assistantMessageId = Date.now().toString();
      let isFirstChunk = true;

      // Clear messages and add the user message when we get the first chunk
      setMessages(prev => {
        const newMessages = [...prev];
        // Only add user message if it's not already the last message (to prevent duplicates)
        if (newMessages.length === 0 || newMessages[newMessages.length - 1].content !== userMessage) {
          newMessages.push({
            id: `user-${Date.now()}`,
            role: 'user',
            content: userMessage
          });
        }
        return newMessages;
      });

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          setIsLoading(false);
          // Refresh conversations to update the last message preview
          fetchConversations();
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
                
                switch (data.type) {
                  case 'message':
                    if (isFirstChunk) {
                      // Add new assistant message on first chunk
                      setMessages(prev => [
                        ...prev,
                        {
                          id: `assistant-${assistantMessageId}`,
                          role: 'assistant',
                          content: data.data.content || ''
                        }
                      ]);
                      isFirstChunk = false;
                    } else {
                      // Update existing assistant message
                      assistantMessage = (assistantMessage || '') + (data.data.content || '');
                      setMessages(prev => {
                        const updatedMessages = [...prev];
                        const lastIndex = updatedMessages.length - 1;
                        if (updatedMessages[lastIndex]?.role === 'assistant') {
                          updatedMessages[lastIndex] = {
                            ...updatedMessages[lastIndex],
                            content: (updatedMessages[lastIndex].content || '') + (data.data.content || '')
                          };
                        }
                        return updatedMessages;
                      });
                    }
                    break;
                    
                  case 'sources':
                    setSources(data.data.sources || []);
                    // Attach sources to the assistant message
                    setMessages(prev => {
                      const updatedMessages = [...prev];
                      const lastIndex = updatedMessages.length - 1;
                      if (updatedMessages[lastIndex]?.role === 'assistant') {
                        updatedMessages[lastIndex] = {
                          ...updatedMessages[lastIndex],
                          sources: data.data.sources
                        };
                      }
                      return updatedMessages;
                    });
                    break;
                    
                  case 'usage':
                    // Handle usage data if needed
                    break;
                    
                  case 'complete':
                    setIsLoading(false);
                    reader.cancel();
                    // Refresh conversations after sending a message
                    refreshConversations();
                    break;
                    
                  case 'error':
                    console.error('Chat error:', data.data.message);
                    // Add error message to chat UI
                    setMessages(prev => [...prev, {
                      id: Date.now().toString(),
                      role: 'system',
                      content: `Error: ${data.data.message}`
                    }]);
                    setIsLoading(false);
                    reader.cancel();
                    // Refresh conversations after sending a message
                    refreshConversations();
                    break;
                }
              } catch (parseError) {
                console.error('Error parsing SSE data:', parseError);
              }
            }
          }
        }
    } catch (error) {
      console.error('Failed to send message:', error);
      // Add error message to chat UI
      setMessages(prev => [
        ...prev, 
        {
          id: Date.now().toString(),
          role: 'system',
          content: 'Error al enviar el mensaje. Por favor, inténtalo de nuevo.'
        }
      ]);
      setIsLoading(false);
      // Refresh conversations after sending a message
      refreshConversations();
    }
  };

const refreshConversations = useCallback(async () => {
  try {
    const response = await fetch('/api/conversations');
    if (response.ok) {
      const data = await response.json();
      setConversations(data);
    } else {
      console.error('Failed to fetch conversations:', response.statusText);
      setMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'system',
          content: '❌ Error al cargar las conversaciones',
          timestamp: new Date().toISOString()
        }
      ]);
    }
  } catch (error) {
    console.error('Error refreshing conversations:', error);
    setMessages(prev => [
      ...prev,
      {
        id: `error-${Date.now()}`,
        role: 'system',
        content: '❌ Error de conexión al cargar las conversaciones',
        timestamp: new Date().toISOString()
      }
    ]);
  }
}, []);

const uploadFilesToWebhook = async (files: FileList) => {
  try {
    setIsProcessingFiles(true);
    const formData = new FormData();
    
    // Add files to form data with proper field name
    Array.from(files).forEach((file, index) => {
      formData.append('file', file); // Note: using 'file' instead of 'files' to match backend expectation
      console.log(`Added file to form data:`, file.name, file.size, file.type);
    });
    
    // Show uploading message
    const uploadingMessageId = `uploading-${Date.now()}`;
    setMessages(prev => [
      ...prev,
      {
        id: uploadingMessageId,
        role: 'system',
        content: '⏳ Procesando documento...',
        timestamp: new Date().toISOString()
      }
    ]);
    
    console.log('Sending request to /build_chatbot with form data:', {
      fileCount: files.length,
      fileNames: Array.from(files).map(f => f.name)
    });
    
    // Directly upload to the Python backend
    const response = await fetch('http://localhost:5000/build_chatbot', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header, let the browser set it with the correct boundary
      headers: {}
    });
    
    console.log('Response status:', response.status);
    const responseText = await response.text();
    console.log('Response text:', responseText);
    
    let responseData;
    try {
      responseData = responseText ? JSON.parse(responseText) : {};
    } catch (e) {
      console.error('Error parsing JSON response:', e);
      throw new Error('Respuesta inválida del servidor');
    }
    
    if (!response.ok) {
      throw new Error(responseData.detail || responseData.message || 'Error al subir el archivo');
    }
    
    console.log('Backend response:', responseData);
    
    if (!responseData.chatbot_id) {
      console.error('No chatbot_id in response:', responseData);
      throw new Error('No se recibió un ID de chatbot del servidor');
    }
    
    // Check status function with retry logic
    const checkStatus = async (chatbotId: string) => {
      try {
        const statusResponse = await fetch('http://localhost:5000/status');
        if (!statusResponse.ok) {
          throw new Error('Error al verificar el estado del chatbot');
        }
        
        const statusData = await statusResponse.json();
        console.log('Estado del chatbot:', statusData);
        
        // Check if the chatbot is ready in the response
        const isReady = statusData.status === 'ready' || 
                       (statusData.chatbots && statusData.chatbots[chatbotId] && 
                        statusData.chatbots[chatbotId].status === 'ready');
        
        if (isReady) {
          console.log('¡Chatbot listo!', statusData);
          
          setMessages(prev => [
            ...prev.filter(msg => msg.id !== uploadingMessageId),
            {
              id: `success-${Date.now()}`,
              role: 'system',
              content: '✅ Documento procesado exitosamente. ¡Puedes hacer preguntas sobre él!',
              timestamp: new Date().toISOString()
            }
          ]);
          
          setCurrentChatbotId(chatbotId);
          return true;
        }
        return false;
      } catch (error) {
        console.error('Error al verificar el estado:', error);
        return false;
      }
    };
    
    // Poll status every 2 seconds
    let attempts = 0;
    const maxAttempts = 30;
    const chatbotId = responseData.chatbot_id;
    
    // Check status immediately
    let isReady = await checkStatus(chatbotId);
    
    if (!isReady) {
      // If not ready, start polling
      const intervalId = setInterval(async () => {
        attempts++;
        isReady = await checkStatus(chatbotId);
        
        if (isReady || attempts >= maxAttempts) {
          clearInterval(intervalId);
          if (attempts >= maxAttempts && !isReady) {
            setMessages(prev => [
              ...prev.filter(msg => msg.id !== uploadingMessageId),
              {
                id: `error-${Date.now()}`,
                role: 'system',
                content: '❌ Tiempo de espera agotado al procesar el documento',
                timestamp: new Date().toISOString()
              }
            ]);
          }
        }
      }, 2000);
    }
    
    // Update the chatbot ID in any case
    setCurrentChatbotId(chatbotId);
    console.log('Chatbot ID establecido:', chatbotId);
    
    // Remove loading message
    setMessages(prev => prev.filter(msg => msg.id !== uploadingMessageId));
    
  } catch (error) {
    console.error('Error uploading file to Python backend:', error);
    setMessages(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'system',
        content: `❌ ${error instanceof Error ? error.message : 'Error al procesar el archivo'}`
      }
    ]);
  } finally {
    setIsProcessingFiles(false);
    setSelectedFiles(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (folderInputRef.current) {
      folderInputRef.current.value = '';
    }
  }
};

const handleKeyDown = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
};

const handleLogout = async () => {
  try {
    const response = await fetch('/api/logout', {
      method: 'POST',
    });
    
    if (response.ok) {
      // Redirect to login page
      window.location.href = '/es-CO/login';
    } else {
      console.error('Failed to logout');
    }
  } catch (error) {
    console.error('Logout error:', error);
  }
};

const handleResetConversation = () => {
  setMessages([]);
  setSources([]);
  setCurrentConversationId(null);
};

const handleSelectConversation = async (conversationId: number, e: unknown) => {
  try {
    // Fetch messages for this conversation
    const response = await fetch(`/api/conversations/${conversationId}/messages`);
    if (response.ok) {
      const data: Message[] = await response.json();
      setMessages(data);
    } else {
      // If there's an error, just clear the chat
      setMessages([]);
    }
    setCurrentConversationId(conversationId);
  } catch (error) {
    console.error('Error selecting conversation:', error);
    // On error, clear the chat and set the conversation ID
    setMessages([]);
    setCurrentConversationId(conversationId);
  }
};

// ... (rest of the code remains the same)

return (
  <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    {/* Header */}
    <header className="bg-white border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
      <div className="flex items-center space-x-3">
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 w-8 h-8 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-lg">C</span>
        </div>
        <h1 className="text-xl font-bold text-gray-800">{process.env.NEXT_PUBLIC_APP_NAME || 'MiChat'}</h1>
      </div>
      <div className="flex items-center space-x-3">
        {/* Model Selector Dropdown */}
        <div className="relative">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as 'openai' | 'gemini' | 'python')}
            className="appearance-none bg-gradient-to-r from-blue-500 to-blue-600 text-white border border-blue-600 rounded-lg py-2 pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-md hover:from-blue-600 hover:to-blue-700 transition-all duration-200"
          >
            <option value="openai" className="bg-blue-500 text-white">{t('models.openai')}</option>
            <option value="gemini" className="bg-blue-500 text-white">{t('models.gemini')}</option>
            <option value="python" className="bg-blue-500 text-white">{t('models.python')}</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-white">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
            </svg>
          </div>
        </div>
        
        <button 
          data-testid="new-conversation"
          className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-md hover:shadow-lg flex items-center space-x-2"
          onClick={handleCreateConversation}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 01-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          <span>{t('interface.newConversation')}</span>
        </button>
        <button 
          className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-md hover:shadow-lg flex items-center space-x-2"
          onClick={handleLogout}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
          </svg>
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </header>

    {/* Chat Area */}
    <div className="flex-1 overflow-hidden flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col shadow-md">
        {/* Search and New Chat */}
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={handleCreateConversation}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            <span>Nueva conversación</span>
          </button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {conversations.length > 0 ? (
            <ul className="py-2">
              {conversations.map((conversation) => (
                <li key={conversation.id} className="px-2 relative group">
                  <div className="flex items-center">
                    <button
                      onClick={(e) => handleSelectConversation(conversation.id, e)}
                      className={`flex-1 text-left px-4 py-2 text-sm rounded-lg transition-colors ${
                        currentConversationId === conversation.id
                          ? 'bg-blue-50 text-blue-600 font-medium'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="truncate pr-6">{conversation.title || 'Nueva conversación'}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(conversation.createdAt).toLocaleDateString()}
                      </div>
                    </button>
                    
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId(menuOpenId === conversation.id ? null : conversation.id);
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-200 transition-colors"
                        aria-label="Opciones de conversación"
                      >
                        <EllipsisVerticalIcon className="h-5 w-5" />
                      </button>
                      
                      {menuOpenId === conversation.id && (
                        <div 
                          ref={menuRef}
                          className="absolute right-0 z-10 mt-1 w-48 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none"
                          role="menu"
                          aria-orientation="vertical"
                          tabIndex={-1}
                        >
                          <div className="py-1" role="none">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteConversation(conversation.id, e);
                              }}
                              className="text-red-600 group flex items-center w-full px-4 py-2 text-sm hover:bg-red-50"
                              role="menuitem"
                              tabIndex={-1}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              Eliminar conversación
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center px-4 text-gray-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-2 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              <p>No hay conversaciones</p>
              <p className="text-sm">Crea una nueva conversación para empezar</p>
            </div>
          )}
        </div>
      </div>
      {/* End of Sidebar */}
      
      {/* Main Chat */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto w-full">
            {messages.length === 0 ? null : (
              <div className="space-y-6">
                {messages.map((message, index) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-3xl rounded-2xl px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-tr-none'
                          : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none shadow-sm'
                      }`}
                    >
                      <div className="prose prose-sm max-w-none">
                        {message.content.split('\n').map((paragraph, i) => (
                          <p key={i}>{paragraph}</p>
                        ))}
                      </div>
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-opacity-20 border-white">
                          <h4 className="text-xs font-medium mb-1">
                            {t('interface.sources') || 'Fuentes:'}
                          </h4>
                          <div className="space-y-1">
                            {message.sources.map((source, i) => (
                              <a
                                key={i}
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs flex items-center text-blue-100 hover:underline"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-3 w-3 mr-1 flex-shrink-0"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                  />
                                </svg>
                                <span className="truncate">
                                  {source.title || source.url}
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-none px-4 py-3 max-w-3xl">
                      <div className="flex space-x-2">
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 bg-white p-4">
          <div className="max-w-4xl mx-auto">
            {/* File Preview */}
            {selectedFiles && selectedFiles.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {Array.from(selectedFiles).map((file, index) => (
                  <div key={index} className="flex items-center bg-blue-50 text-blue-700 text-sm rounded-lg px-3 py-1.5">
                    <span className="truncate max-w-xs">{file.name}</span>
                    <button 
                      type="button"
                      onClick={() => {
                        const newFiles = new DataTransfer();
                        Array.from(selectedFiles).forEach((f, i) => {
                          if (i !== index) newFiles.items.add(f);
                        });
                        setSelectedFiles(newFiles.files.length > 0 ? newFiles.files : null);
                      }}
                      className="ml-2 text-blue-500 hover:text-blue-700"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div className="relative">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  data-testid="chat-input"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('interface.placeholder') || 'Escribe un mensaje...'}
                  className={`w-full border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent resize-none text-gray-800 py-3.5 pl-5 pr-14 shadow-sm transition-all duration-200 ${
                    isLoading ? 'pr-12' : ''
                  }`}
                  style={{
                    minHeight: '56px',
                    maxHeight: '200px',
                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                  }}
                  rows={1}
                  disabled={isLoading}
                />
                {isLoading ? (
                  <div className="absolute right-3 bottom-3.5">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                ) : (
                  <button
                    data-testid="send-button"
                    onClick={handleSend}
                    disabled={!inputValue.trim() && !selectedFiles}
                    className={`absolute right-2 bottom-2 p-2 rounded-full transition-all duration-200 ${
                      !inputValue.trim() && !selectedFiles
                        ? 'text-gray-300 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                    }`}
                    style={{
                      boxShadow: !inputValue.trim() && !selectedFiles 
                        ? 'none' 
                        : '0 4px 6px -1px rgba(37, 99, 235, 0.2), 0 2px 4px -1px rgba(37, 99, 235, 0.06)'
                    }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                    </svg>
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                <div className="flex items-center space-x-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleFileChange}
                    multiple
                  />
                  {isFolderUploadSupported && (
                    <input
                      type="file"
                      ref={folderInputRef}
                      className="hidden"
                      onChange={handleFileChange}
                      multiple
                      // @ts-ignore
                      webkitdirectory=""
                    />
                  )}
                  <button
                    type="button"
                    onClick={triggerFileInput}
                    className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    title="Adjuntar archivo"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
                    </svg>
                  </button>
                  {isFolderUploadSupported && (
                    <button
                      type="button"
                      onClick={triggerFolderInput}
                      className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                      title="Adjuntar carpeta"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                      </svg>
                    </button>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {t('interface.hint') || 'Presiona Enter para enviar, Shift+Enter para nueva línea'}
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* End of Input Area */}
      </div>
      {/* End of Main Chat */}
    </div>
    {/* End of Chat Area */}
  </div>
);
}
