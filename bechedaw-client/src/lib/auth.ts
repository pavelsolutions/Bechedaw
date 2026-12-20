import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

const client = new MongoClient(
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/bechedaw-db",
);

//  auth
const db = client.db("bechedaw-db");

// Mongoose connects eagerly, but Better Auth's Mongo adapter performs its
// first operations during the request. Explicitly open (or reuse) the driver
// connection before handing the request to Better Auth on serverless hosts.
export const ensureAuthDatabase = async (): Promise<void> => {
  await client.connect();
};

export const auth = betterAuth({
  baseURL:
    process.env.BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ??
    "http://localhost:3000",
  secret:
    process.env.BETTER_AUTH_SECRET ??
    "build-only-secret-not-for-production",
  database: mongodbAdapter(db, {
    client,
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "user",
        input: false,
      },
      sellerStatus: {
        type: "string",
        required: false,
        input: false,
      },
      isBanned: {
        type: "boolean",
        required: true,
        defaultValue: false,
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        input: false,
      },
      address: {
        type: "string",
        required: false,
        input: false,
      },
      businessName: {
        type: "string",
        required: false,
        input: false,
      },
      businessDescription: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  plugins: [jwt()],
});
