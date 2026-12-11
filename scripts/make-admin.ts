import { getMongoClient } from "@/server/lib/mongo-client";

// Usage: npm run make-admin -- someone@example.com
// For the production database: MONGODB_URI="<production uri>" npm run make-admin -- someone@example.com
async function main() {
    const email = process.argv[2]?.trim().toLowerCase();
    const client = getMongoClient();
    const db = client.db();
    const users = db.collection("user");

    console.log(`Database: "${db.databaseName}"`);

    if (email) {
        const result = await users.updateOne({ email }, { $set: { role: "admin" } });
        if (result.matchedCount === 1) {
            console.log(`${email} is now an admin.`);
            return;
        }
        console.error(`No user with email "${email}".`);
    } else {
        console.error("Usage: npm run make-admin -- someone@example.com");
    }

    const existing = await users.find({}, { projection: { email: 1, role: 1 } }).limit(20).toArray();
    console.log(existing.length ? "Existing users:" : "There are no users yet. Register first.");
    for (const user of existing) console.log(`- ${user.email} (${user.role ?? "user"})`);
    process.exitCode = 1;
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => getMongoClient().close());
