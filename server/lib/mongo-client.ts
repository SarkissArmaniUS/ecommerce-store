import { MongoClient } from "mongodb";

// Separate from Mongoose: Better Auth's adapter needs a native MongoClient.
// Cached on globalThis so hot reload and serverless reuse one client.
const g = globalThis as typeof globalThis & { _mongoClient?: MongoClient };

export function getMongoClient(): MongoClient {
    if (!g._mongoClient) {
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error("MONGODB_URI is not set");
        g._mongoClient = new MongoClient(uri);
    }
    return g._mongoClient;
}
