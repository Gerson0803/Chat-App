import { PaperAirplaneIcon, PaperClipIcon, FolderIcon } from '@heroicons/react/24/outline';
import { useRef, useState } from 'react';

interface ChatInputProps {
  inputValue: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onFileSelect: (files: FileList | null) => void;
  onFolderSelect: (files: FileList | null) => void;
  isSending: boolean;
  selectedFiles: FileList | null;
  isFolderUploadSupported: boolean;
}

export default function ChatInput({
  inputValue,
  onInputChange,
  onSend,
  onFileSelect,
  onFolderSelect,
  isSending,
  selectedFiles,
  isFolderUploadSupported,
}: ChatInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isComposing, setIsComposing] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      onSend();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFileSelect(e.target.files);
  };

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFolderSelect(e.target.files);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const triggerFolderInput = () => {
    folderInputRef.current?.click();
  };

  return (
    <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
      {/* File preview */}
      {selectedFiles && selectedFiles.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {Array.from(selectedFiles).map((file, index) => (
            <div 
              key={index} 
              className="bg-blue-100 text-blue-800 text-xs px-3 py-1.5 rounded-full flex items-center shadow-sm dark:bg-blue-900 dark:text-blue-200"
            >
              <PaperClipIcon className="h-3 w-3 mr-1" />
              <span className="truncate max-w-xs">{file.name}</span>
              <button 
                onClick={() => {
                  const dt = new DataTransfer();
                  for (let i = 0; i < selectedFiles.length; i++) {
                    if (i !== index) {
                      dt.items.add(selectedFiles[i]);
                    }
                  }
                  onFileSelect(dt.files.length > 0 ? dt.files : null);
                }}
                className="ml-2 text-blue-500 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end space-x-2">
        <div className="flex space-x-1">
          <button
            onClick={triggerFileInput}
            className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title="Adjuntar archivos"
            type="button"
          >
            <PaperClipIcon className="h-5 w-5" />
          </button>
          
          {isFolderUploadSupported && (
            <button
              onClick={triggerFolderInput}
              className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Adjuntar carpeta"
              type="button"
            >
              <FolderIcon className="h-5 w-5" />
            </button>
          )}
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
          accept=".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
        />
        
        {isFolderUploadSupported && (
          <input
            type="file"
            ref={folderInputRef}
            onChange={handleFolderChange}
            className="hidden"
            multiple
            // @ts-ignore - webkitdirectory is not in the type definition
            webkitdirectory=""
            directory=""
          />
        )}

        <div className="flex-1 relative">
          <div className="relative">
            <textarea
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => setIsComposing(false)}
              placeholder="Escribe un mensaje..."
              className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-2xl py-3 px-4 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none max-h-32"
              rows={1}
              disabled={isSending}
            />
            <button
              onClick={onSend}
              disabled={isSending || (!inputValue.trim() && !selectedFiles)}
              className={`absolute right-2 bottom-2 p-2 rounded-full transition-colors ${
                isSending || (!inputValue.trim() && !selectedFiles)
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
              type="button"
            >
              <PaperAirplaneIcon className="h-5 w-5" />
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
            Presiona Enter para enviar, Shift+Enter para un salto de línea
          </p>
        </div>
      </div>
    </div>
  );
}
