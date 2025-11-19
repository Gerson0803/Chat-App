// Simple test to verify the authentication flow
require('dotenv').config({ path: '.env.local' });

console.log('Testing authentication flow...');

// Test 1: Check if environment variables are set
console.log('NEXTAUTH_URL:', process.env.NEXTAUTH_URL);
console.log('NEXTAUTH_SECRET:', process.env.NEXTAUTH_SECRET ? 'SET' : 'NOT SET');

// Test 2: Check if the redirect URL is correct
const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
const redirectUrl = `${baseUrl}/es-CO/chat`;
console.log('Expected redirect URL:', redirectUrl);

console.log('Test completed.');