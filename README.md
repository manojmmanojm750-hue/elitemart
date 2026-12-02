# elitemart

Live URL: https://elitemart-one.vercel.app/

Elite Mart is a React + Vite e-commerce storefront featuring Supabase Authentication (Google OAuth & Email/Password), user cross-checking, and real-time visitor behavior auditing with Resend email dossiers.

## Features
- **Storefront**: Home, category & price/rating filtered catalog, product details gallery, cart, checkout, wishlist, and user profile.
- **Authentication**: Google OAuth and Email/Password Sign-Up/Sign-In via Supabase Auth with server-verified session cross-checking (`supabase.auth.getUser()`) and guest-to-user cart/wishlist merging.
- **Visitor Behavior Auditing**: Tracks page dwell time, scroll depth, clicks, rage clicks, copy events, device brand/model detection, lead intent scoring, and HTML email dossiers via Resend (`/api/visitors`).

## Local Setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase and Resend credentials.
3. Run the development server: `npm run dev`

## Production Deployment (Vercel)
- **Vercel Environment Variables**: Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `RESEND_API_KEY`, and `CONTACT_NOTIFICATION_EMAIL`.
- **Supabase Auth URL Configuration**: Set Site URL to `https://elitemart-one.vercel.app` and add `https://elitemart-one.vercel.app/**` (plus `http://localhost:5173/**` for local dev) to Redirect URLs.
- **Google Cloud Console**: Add `https://elitemart-one.vercel.app` to Authorized JavaScript origins.
