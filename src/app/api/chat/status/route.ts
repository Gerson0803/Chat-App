import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const response = await fetch('http://localhost:5000/status');
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error checking backend status:', error);
    return NextResponse.json(
      { 
        status: 'error',
        message: 'No se pudo conectar con el servidor de procesamiento',
        chatbot_ready: false
      },
      { status: 500 }
    );
  }
}
