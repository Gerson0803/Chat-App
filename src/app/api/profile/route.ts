import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function DELETE(req: NextRequest) {
  try {
    // Verificar la sesión del usuario
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    // Obtener el ID del usuario autenticado
    const user = await prisma.$queryRaw`
      SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1
    ` as any[];

    if (!user || !user[0]?.id) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 404 }
      );
    }

    const userId = user[0].id;

    // Eliminar todas las conversaciones y mensajes del usuario
    // (esto se puede hacer con una eliminación en cascada si está configurado en la base de datos)
    await prisma.$executeRaw`
      DELETE FROM messages WHERE user_id = ${userId};
      DELETE FROM conversations WHERE user_id = ${userId};
    `;

    // Finalmente, eliminar el usuario
    await prisma.$executeRaw`
      DELETE FROM users WHERE id = ${userId};
    `;

    // Cerrar la sesión del usuario
    const response = NextResponse.json(
      { success: true, message: 'Cuenta eliminada exitosamente' },
      { status: 200 }
    );

    // Eliminar las cookies de sesión
    response.cookies.set({
      name: 'next-auth.session-token',
      value: '',
      expires: new Date(0),
      path: '/',
    });

    response.cookies.set({
      name: '__Secure-next-auth.session-token',
      value: '',
      expires: new Date(0),
      path: '/',
      secure: true,
    });

    return response;
  } catch (error) {
    console.error('Error al eliminar la cuenta:', error);
    return NextResponse.json(
      { error: 'Error al eliminar la cuenta' },
      { status: 500 }
    );
  }
}
