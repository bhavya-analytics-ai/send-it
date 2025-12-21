This is a [Next.js](https://nextjs.org) project built for **SEND IT**, a tone-based text rewriting app.

The frontend focuses on fast interaction, tone selection, and spam-friendly rewrites with client-side rate limiting.

## Getting Started

First, run the development server:

npm run dev  
or  
yarn dev  
or  
pnpm dev  
or  
bun dev  

Open http://localhost:3000 with your browser to see the app.

You can start editing the UI by modifying app/page.tsx.  
The page auto-updates as you edit the file.

## Features

- Textarea input for message drafts
- Tone selection: Flirty, Ragebait, Trash Talk, Block Speedrun
- Fast rewrite interactions
- Client-side rate limiting (3 rewrites per minute)
- Countdown timer for reset
- Multiple rewrite outputs stacked
- Abortable requests to prevent UI freezing

## Project Structure

- app/page.tsx — main page layout
- components/TextInput.tsx — rewrite logic and rate limiting
- components/PerceptionBar.tsx — optional tone feedback UI
- app/globals.css — global styles

## Learn More

- Next.js Documentation: https://nextjs.org/docs
- Learn Next.js: https://nextjs.org/learn

## Deploy on Vercel

Deploy using the Vercel Platform: https://vercel.com/new  
See Next.js deployment docs for details.
