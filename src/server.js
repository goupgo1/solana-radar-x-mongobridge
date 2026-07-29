const express = require('express');
const { MongoClient } = require('mongodb');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const DATABASE = process.env.MONGO_DATABASE || 'solana-radar-x';
const BRIDGE_API_KEY = process.env.BRIDGE_API_KEY;

let db;

async function getDb() {
  if (db) return db;
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DATABASE);
  console.log('[bridge] connected to MongoDB Atlas');
  return db;
}

function requireApiKey(req, res, next) {
  const key = req.header('x-api-key');
  if (!BRIDGE_API_KEY || key !== BRIDGE_API_KEY) {
    return res.status(401).json({ error: 'invalid or missing x-api-key' });
  }
  next();
}

app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/insertOne', requireApiKey, async (req, res) => {
  try {
    const { collection, document } = req.body;
    const database = await getDb();
    const result = await database.collection(collection).insertOne(document);
    res.json({ insertedId: result.insertedId });
  } catch (err) {
    console.error('[bridge] insertOne error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/updateOne', requireApiKey, async (req, res) => {
  try {
    const { collection, filter, update, upsert } = req.body;
    const database = await getDb();
    const result = await database
      .collection(collection)
      .updateOne(filter, update, { upsert: Boolean(upsert) });
    res.json({ matchedCount: result.matchedCount, modifiedCount: result.modifiedCount });
  } catch (err) {
    console.error('[bridge] updateOne error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/findOne', requireApiKey, async (req, res) => {
  try {
    const { collection, filter, sort } = req.body;
    const database = await getDb();
    let cursor = database.collection(collection).find(filter || {});
    if (sort) cursor = cursor.sort(sort);
    const document = await cursor.limit(1).next();
    res.json({ document: document || null });
  } catch (err) {
    console.error('[bridge] findOne error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/find', requireApiKey, async (req, res) => {
  try {
    const { collection, filter, sort, limit } = req.body;
    const database = await getDb();
    let cursor = database.collection(collection).find(filter || {});
    if (sort) cursor = cursor.sort(sort);
    if (limit) cursor = cursor.limit(Number(limit));
    const documents = await cursor.toArray();
    res.json({ documents });
  } catch (err) {
    console.error('[bridge] find error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[bridge] listening on port ${PORT}`);
});
