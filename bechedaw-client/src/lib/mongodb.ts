
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is not configured.");
}

declare global {
  var mongodbClient: MongoClient | undefined;
  var mongodbClientPromise: Promise<MongoClient> | undefined;
}

const client =
  global.mongodbClient ?? new MongoClient(uri);

if (process.env.NODE_ENV !== "production") {
  global.mongodbClient = client;
}

const clientPromise =
  global.mongodbClientPromise ?? client.connect();

if (process.env.NODE_ENV !== "production") {
  global.mongodbClientPromise = clientPromise;
}

export const db = client.db("bechedaw-db");
export { client };
export default clientPromise;
