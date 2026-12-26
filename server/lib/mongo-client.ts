import { MongoClient } from "mongodb";

// Native client for Better Auth, cached on globalThis.
const g = globalThis as typeof globalThis & { _mongoClient?: MongoClient };

export function getMongoClient(): MongoClient {
    if (!g._mongoClient) {
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error("MONGODB_URI is not set");
        g._mongoClient = new MongoClient(uri);
    }
    return g._mongoClient;
}
