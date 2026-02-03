# DM System — AI Dungeon Master

Premium AI Dungeon Master app for D&D 2024+.

## Features

- AI-powered Dungeon Master with tool-calling for deterministic rules
- SRD 5.2 rules via RAG (Pinecone)
- Campaign and session management
- Combat tracking with initiative and conditions
- Support for D&D Beyond excerpts via Rule Cards
- Clocks, quests, and story continuity

## Stack

- **Frontend**: Next.js (pages router), TypeScript, Tailwind CSS
- **Auth & Database**: Firebase Auth + Firestore
- **Vector Search**: Pinecone
- **AI**: OpenAI Responses API

## Getting Started

### Prerequisites

- Node.js >= 20.x
- Firebase project with Auth and Firestore enabled
- Pinecone account and index
- OpenAI API key

### Setup

1. Clone the repository

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy environment variables:
   ```bash
   cp .env.local.example .env.local
   ```

4. Fill in your credentials in `.env.local`

5. Run the development server:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── components/     # React components
├── contexts/       # React contexts (auth, etc.)
├── lib/
│   ├── firebase/   # Firebase client and admin SDK
│   ├── pinecone/   # Vector search
│   └── dm/         # DM brain and tools
├── pages/
│   ├── api/        # API routes
│   ├── campaigns/  # Campaign pages
│   └── ...
└── types/          # TypeScript types
```

## Environment Variables

See `.env.local.example` for required variables.

## License

Private - All rights reserved.
