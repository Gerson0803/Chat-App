import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const conversationId = parseInt(params.id, 10);
    
    if (isNaN(conversationId)) {
      return NextResponse.json(
        { error: 'ID de conversación no válido' },
        { status: 400 }
      );
    }

    // Delete messages first (due to foreign key constraint)
    await prisma.message.deleteMany({
      where: { conversationId }
    });

    // Then delete the conversation
    await prisma.conversation.delete({
      where: { id: conversationId }
    });

    return NextResponse.json(
      { message: 'Conversación eliminada correctamente' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error al eliminar la conversación:', error);
    return NextResponse.json(
      { error: 'Error al eliminar la conversación' },
      { status: 500 }
    );
  }
}
