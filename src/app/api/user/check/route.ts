import { NextResponse } from 'next/server';
import { prisma } from '../../../../../src/lib/prisma';

export async function POST(request: Request) {
  try {
    const { name, email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // If user doesn't exist, create a new one if name is provided
    if (!user && name) {
      user = await prisma.user.create({
        data: {
          username: name, // Use username instead of name
          email: email.toLowerCase(),
        },
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Return user data without sensitive information
    const { password, ...userWithoutPassword } = user;
    
    return NextResponse.json(
      { user: userWithoutPassword, exists: !!user },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error checking user:', error);
    return NextResponse.json(
      { error: 'Error checking user' },
      { status: 500 }
    );
  }
}