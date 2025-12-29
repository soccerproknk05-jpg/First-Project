# Teen Opportunities — Starter

Minimal Next.js + TypeScript starter for the teen opportunities app.

Getting started

1. Install dependencies:

```bash
npm install
```

2. Add env vars in `.env.local`:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NEXTAUTH_URL` (e.g. http://localhost:3000)
 - `NEXTAUTH_SECRET`
 - `OPENAI_API_KEY` (optional — used for resume analysis)

3. Run dev:

```bash
npm run dev
```

Upload & onboarding pages:

- Onboard: `http://localhost:3000/onboarding`
- Upload resume: `http://localhost:3000/upload`

Embeddings (optional semantic recommendations):

- To compute and cache embeddings for opportunities, call the refresh endpoint:

	```bash
	curl -X POST http://localhost:3000/api/embeddings/refresh \
		-H "Authorization: Bearer <your-server-token-if-needed>"
	```

- This requires `OPENAI_API_KEY` set in `.env.local`. The endpoint writes `data/opportunities_embeddings.json`.

Async embedding worker:

- To enqueue single items for embedding (instead of recalculating the whole dataset), send POST to:

	- `POST /api/embeddings/enqueue` with JSON body `{ id, text }` (authenticated).

- Run the worker to process the queue manually:

	```bash
	node scripts/process_embeddings.js
	```

	The worker reads `data/embed_queue.json`, computes embeddings using `OPENAI_API_KEY`, writes results to `data/opportunities_embeddings.json`, and updates job statuses in the queue file.


Notes:
- This starter stores profile info locally at `data/users.json`. For production, replace with a proper database and file storage (Supabase/Firebase/AWS S3).

