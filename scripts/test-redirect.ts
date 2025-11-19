import { getBestMatchingPath, CHAT_PATHS, LOGIN_PATHS } from '../src/lib/redirect-utils';

console.log('Testing redirect utilities...');

// Test chat paths
console.log('\nTesting chat paths:');
const chatPath = getBestMatchingPath('/chat', CHAT_PATHS);
console.log('Chat path result:', chatPath);

const localizedChatPath = getBestMatchingPath('/es-CO/chat', CHAT_PATHS);
console.log('Localized chat path result:', localizedChatPath);

// Test login paths
console.log('\nTesting login paths:');
const loginPath = getBestMatchingPath('/login', LOGIN_PATHS);
console.log('Login path result:', loginPath);

const localizedLoginPath = getBestMatchingPath('/es-CO/login', LOGIN_PATHS);
console.log('Localized login path result:', localizedLoginPath);

console.log('\nTest completed.');