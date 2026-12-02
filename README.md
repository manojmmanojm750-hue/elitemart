# elitemart

Elite Mart is a React + Vite e-commerce storefront featuring Supabase Google Sign-In, user cross-checking, and real-time visitor behavior auditing with Resend email dossiers.

## Features
- **Storefront**: Home, category & price/rating filtered catalog, product details gallery, cart, checkout, wishlist, and user profile.
- **Authentication**: Google OAuth via Supabase Auth with server-verified session cross-checking (`supabase.auth.getUser()`) and guest-to-user cart/wishlist merging.
- **Visitor Behavior Auditing**: Tracks page dwell time, scroll depth, clicks, rage clicks, copy events, device brand/model detection, lead intent scoring, and HTML email dossiers via Resend (`/api/visitors`).

## Setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase and Resend credentials.
3. Run the development server: `npm run dev`
