# Smart Interview Question Recommender

Single-folder Next.js app: paste a job description → extracts skills (via OpenAI) → returns curated practice questions.

## Requirements
- Node.js 18+
- VS Code (or any code editor)
- An OpenAI API key (put into `.env.local`)

## Setup (VS Code)
1. Open VS Code and choose **Open Folder** → `smart-interview-recommender`.
2. Copy `.env.local.example` to `.env.local` and put your API key:
Install dependencies:
```bash
npm install