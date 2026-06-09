# Skill Studio v0.2

Next.js engineering skeleton for generating Codex skills.

## Run

```powershell
npm install --cache .\.npm-cache
node .\node_modules\next\dist\bin\next dev --hostname 127.0.0.1 --port 8770
```

## OpenAI API

Create `.env.local`:

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

Restart the dev server after changing `.env.local`.

When `OPENAI_API_KEY` is present:

- `POST /api/tune` uses the OpenAI Responses API with structured JSON output.
- `POST /api/generate` uses the OpenAI Responses API to generate a complete skill file tree.
- If the OpenAI request fails, the route returns `mode: "rules-fallback"` and uses the local rules engine.

Without `OPENAI_API_KEY`, routes return `mode: "rules"`.

## API

- `POST /api/tune`
- `POST /api/generate`
- `POST /api/validate`
