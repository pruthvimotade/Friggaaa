import { connect, tables } from "./db";
import mongoose from "mongoose";
await connect();
if (
  mongoose.connection.name !== "opportunityos_demo" ||
  process.env.NODE_ENV === "production" ||
  process.argv[2] !== "--confirm-demo"
)
  throw Error("Use only with opportunityos_demo and --confirm-demo");
for (const model of Object.values(tables)) await model.deleteMany({});
await mongoose.disconnect();
