declare namespace NodeJS {
  interface ProcessEnv {
    // Branding
    NEXT_PUBLIC_APP_NAME: string;
    
    // n8n
    N8N_WEBHOOK_URL: string;
    N8N_BASE_URL: string;
    N8N_WEBHOOK_PATH: string;
    N8N_API_KEY: string;
    
    // File upload webhook
    FILE_UPLOAD_WEBHOOK_URL: string;
    
    // i18n
    DEFAULT_LOCALE: string;
    SUPPORTED_LOCALES: string;
    
    // DB
    DATABASE_URL: string;
    NODE_ENV: 'development' | 'production';
    LOG_LEVEL: string;
    APP_VERSION: string;
  }
}