const express = require('express');
const { MongoClient } = require('mongodb');

const app = express();
app.use(express.json({ limit: '25mb' }));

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

app.post('/insertMany', requireApiKey, async (req, res) => {
  try {
    const { collection, documents } = req.body;
    if (!Array.isArray(documents) || documents.length === 0) {
      return res.json({ insertedCount: 0 });
    }
    const database = await getDb();
    const result = await database.collection(collection).insertMany(documents, { ordered: false });
    res.json({ insertedCount: result.insertedCount });
  } catch (err) {
    console.error('[bridge] insertMany error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/bulkWrite', requireApiKey, async (req, res) => {
  try {
    const { collection, operations } = req.body;
    if (!Array.isArray(operations) || operations.length === 0) {
      return res.json({ modifiedCount: 0 });
    }
    const database = await getDb();
    const result = await database.collection(collection).bulkWrite(operations, { ordered: false });
    res.json({ modifiedCount: result.modifiedCount, matchedCount: result.matchedCount });
  } catch (err) {
    console.error('[bridge] bulkWrite error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/count', requireApiKey, async (req, res) => {
  try {
    const { collection, filter } = req.body;
    const database = await getDb();
    const count = await database.collection(collection).countDocuments(filter || {});
    res.json({ count });
  } catch (err) {
    console.error('[bridge] count error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/dbstats', requireApiKey, async (req, res) => {
  try {
    const database = await getDb();
    const stats = await database.command({ dbStats: 1 });
    res.json({ storageSize: stats.storageSize, dataSize: stats.dataSize });
  } catch (err) {
    console.error('[bridge] dbstats error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/aggregate', requireApiKey, async (req, res) => {
  try {
    const { collection, pipeline } = req.body;
    const database = await getDb();
    const results = await database.collection(collection).aggregate(pipeline || []).toArray();
    res.json({ results });
  } catch (err) {
    console.error('[bridge] aggregate error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[bridge] listening on port ${PORT}`);
});
