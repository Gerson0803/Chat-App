import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Test the database connection by fetching a user
    const userCount = await prisma.user.count();
    
    return NextResponse.json({
      success: true,
      message: `Database connection successful. Found ${userCount} users.`,
    });
  } catch (error) {
    console.error('Database connection error:', error);
    return NextResponse.json({
      success: false,
      message: 'Database connection failed.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}