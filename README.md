
# Hollywood Global Casting

## Project Configuration

This project uses vanilla HTML, CSS and JavaScript,
with Supabase for backend services.

Supabase configuration is generated during deployment
using Vercel environment variables.

## Environment Variables

Configure these variables in Vercel:

SUPABASE_URL

SUPABASE_PUBLISHABLE_KEY

## Vercel Deployment

1. Connect this GitHub repository to Vercel.
2. Open Project Settings.
3. Select Environment Variables.
4. Add SUPABASE_URL.
5. Add SUPABASE_PUBLISHABLE_KEY.
6. Select Production, Preview and Development as required.
7. Redeploy the project.

Vercel runs the build command:

npm run build

The build generates public-config.js automatically.

## Security

The Supabase publishable key is browser-accessible.

Never expose a Supabase secret key or service_role key
in HTML or frontend JavaScript.

Database tables and storage buckets must have
appropriate Row Level Security policies.

Privileged operations must be handled through
secure server-side functions.

## Project Notes

The supplied admin.html is currently a demo dashboard.

The index.html page does not currently initialize Supabase.

The supplied project does not include signin.html,
although profile.html references it.
