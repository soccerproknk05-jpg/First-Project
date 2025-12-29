#!/usr/bin/env node
const fs = require('fs').promises;
const path = require('path');

async function getEmbedding(text) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY not set');

  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: text }),
  });
  const data = await res.json();
  return data?.data?.[0]?.embedding || null;
}

async function main() {
  const QUEUE = path.join(process.cwd(), 'data', 'embed_queue.json');
  const OUT = path.join(process.cwd(), 'data', 'opportunities_embeddings.json');

  try {
    const rawQueue = await fs.readFile(QUEUE, 'utf8');
    const queue = JSON.parse(rawQueue || '[]');
    if (!queue.length) {
      console.log('No queued items.');
      return;
    }

    let outEmb = {};
    try {
      const rawOut = await fs.readFile(OUT, 'utf8');
      outEmb = JSON.parse(rawOut || '{}');
    } catch {}

    for (let i = 0; i < queue.length; i++) {
      const job = queue[i];
      if (job.status && job.status !== 'pending') continue;
      console.log(`Processing ${job.id}...`);
      try {
        const emb = await getEmbedding(job.text);
        if (emb) {
          outEmb[job.id] = emb;
          job.status = 'done';
          job.processedAt = new Date().toISOString();
          console.log(`Processed ${job.id}`);
        } else {
          job.status = 'failed';
          job.processedAt = new Date().toISOString();
          console.warn(`No embedding for ${job.id}`);
        }
      } catch (e) {
        job.status = 'failed';
        job.processedAt = new Date().toISOString();
        job.error = String(e);
        console.error('Error processing', job.id, e);
      }
    }

    await fs.writeFile(OUT, JSON.stringify(outEmb, null, 2), 'utf8');
    await fs.writeFile(QUEUE, JSON.stringify(queue, null, 2), 'utf8');
    console.log('Processing complete.');
  } catch (e) {
    console.error('Worker error', e);
    process.exit(1);
  }
}

main();
