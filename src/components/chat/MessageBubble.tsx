import { UserCircleIcon, CpuChipIcon } from '@heroicons/react/24/outline';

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

interface MessageBubbleProps {
  message: Message;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  
  return (
    <div className={`flex mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex ${isUser ? 'flex-row-reverse' : 'flex-row'} max-w-3xl w-full`}>
        <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${isUser ? 'ml-3 bg-blue-500' : 'mr-3 bg-purple-500'} text-white`}>
          {isUser ? (
            <UserCircleIcon className="h-6 w-6" />
          ) : (
            <CpuChipIcon className="h-5 w-5" />
          )}
        </div>
        
        <div className={`px-4 py-3 rounded-2xl ${isUser 
          ? 'bg-blue-500 text-white rounded-br-none' 
          : 'bg-gray-100 text-gray-800 rounded-bl-none dark:bg-gray-700 dark:text-gray-200'}`}>
          <div className="whitespace-pre-wrap">{message.content}</div>
          
          {message.sources && message.sources.length > 0 && (
            <div className="mt-2 pt-2 border-t border-opacity-20 border-gray-300 dark:border-gray-600">
              <div className="text-xs font-medium mb-1 opacity-80">Fuentes:</div>
              <div className="space-y-1">
                {message.sources?.map((source: MessageSource, index: number) => (
                  <a
                    key={index}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs text-blue-100 hover:underline truncate dark:text-blue-300"
                    title={source.title}
                  >
                    {source.title || `Fuente ${index + 1}`}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
