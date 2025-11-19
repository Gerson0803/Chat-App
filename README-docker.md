The application is pre-configured with environment variables for:
- Database connection to your PostgreSQL instance
- Google OAuth authentication
- n8n webhook integration (both test and production)
- Multi-language support (es-CO, en-US, es-ES)
- AI model selection (OpenAI, Gemini, and Python) with model-specific webhooks

## Webhook Configuration

The application is configured with separate webhooks for each AI model:

**OpenAI:**
- Messages: `https://sswebhookss.gersonzambrano.website/webhook/92dbab27-3596-405b-a5bf-d8ad1491777e`
- File Upload: `https://sswebhookss.gersonzambrano.website/form/67911b23-1f1a-4519-947b-7d3b636b474e`

**Gemini:**
- Messages: `https://sswebhookss.gersonzambrano.website/webhook/e26fc1da-1f0b-4391-9e8b-19736d89b924-gemini`
- File Upload: `https://sswebhookss.gersonzambrano.website/form/82848bc4-5ea2-4e5a-8bb6-3c09b94a8c5d`

**Python:**
- The Python backend runs on `http://localhost:5000` by default
- File uploads are not currently supported for the Python model

## Useful Docker Commands

- **Start services**: `docker-compose up -d`
- **Stop services**: `docker-compose down`
- **View logs**: `docker-compose logs -f frontend`
- **Execute commands in container**: `docker-compose exec frontend /bin/sh`

## Traefik Integration

This setup includes Traefik labels for automatic HTTPS configuration:
- Automatic SSL certificate generation via Let's Encrypt
- HTTP to HTTPS redirection
- Automatic routing based on hostname

## Notes

- The application uses an external Traefik network for reverse proxy and SSL termination
- All environment variables are pre-configured in the docker-compose file
- The service is set up to automatically obtain SSL certificates via Let's Encrypt
- Make sure to update the domain name in the Traefik labels if you're using a different domain
- The Python backend needs to be running separately for the Python model to work