# AI Automation Platform

A production-grade AI automation dashboard built with Next.js, TypeScript, and React Three Fiber. Powered by HENU OS.

## Features

- **6 AI Automation Agents**
  - Contextual RAG Agent: Document analysis with RAG
  - AI News & Podcast: Curated content generation
  - AI Travel Agent: Personalized travel planning with memory
  - AI Teaching Team: Multi-agent learning system
  - AI Chess Agent: Strategic game analysis
  - AI Data Analysis: Advanced data processing

- **Stunning 3D Galaxy Background**
  - Built with React Three Fiber
  - Smooth parallax animations
  - Performance-optimized lazy loading

- **Modern UI/UX**
  - Glassmorphism design
  - Dark theme with silver and light purple accents
  - Smooth animations with Framer Motion
  - Fully responsive

- **Backend Integration**
  - Next.js API Routes (Edge-compatible)
  - Supabase for data persistence
  - Contact form with validation

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **3D Graphics**: Three.js, React Three Fiber, Drei
- **Animations**: Framer Motion
- **Backend**: Next.js API Routes
- **Database**: Supabase
- **Deployment**: Vercel-ready

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

Add your Supabase credentials to `.env`.

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API Routes
│   │   │   ├── agents/         # AI agent endpoints
│   │   │   └── contact/        # Contact form endpoint
│   │   ├── automation/[agent]/ # Dynamic agent pages
│   │   ├── contact/            # Contact page
│   │   ├── henu-os/            # HENU OS info page
│   │   ├── layout.tsx          # Root layout with 3D background
│   │   ├── page.tsx            # Home page
│   │   └── globals.css         # Global styles
│   ├── components/             # React components
│   │   ├── GalaxyBackground.tsx
│   │   └── GalaxyCanvas.tsx
│   ├── services/               # AI agent services
│   └── lib/                    # Utilities
├── supabase/                   # Database migrations
├── next.config.mjs             # Next.js configuration
└── tailwind.config.js          # Tailwind configuration
```

## Deployment

This app is optimized for Vercel deployment:

1. Connect your repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy

The app will work without any modifications.

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Routes

- `/` - Home page with AI agent cards
- `/automation/[agent-name]` - Individual agent interaction pages
- `/henu-os` - About HENU OS
- `/contact` - Contact form
- `/api/agents/*` - AI agent API endpoints
- `/api/contact` - Contact form submission

## Performance

- Server-side API calls for AI processing
- Lazy-loaded 3D graphics
- Optimized bundle size
- Mobile responsive
- Edge-compatible API routes

## License

MIT
