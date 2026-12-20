import { spawn, execFileSync } from "node:child_process";
import mongoose from "mongoose";
const name = "opportunityos_test_" + crypto.randomUUID().replaceAll("-", "");
const MONGO_URI = "mongodb://127.0.0.1:27017/" + name;
const env = {
  ...process.env, MONGO_URI, PORT: "4104",
  BRAVE_SEARCH_API_KEY: "", BRAVE_STORAGE_ALLOWED: "false", BRAVE_DAILY_LIMIT: "0",
  HUNTER_API_KEY: "", HUNTER_DAILY_LIMIT: "0",
  APOLLO_API_KEY: "", APOLLO_DAILY_LIMIT: "0",
  GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", GOOGLE_REDIRECT_URI: "",
};
let server;
let disposable = false;
try {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 4000 });
  if (mongoose.connection.name !== name ||
      (await mongoose.connection.db.listCollections().toArray()).length)
    throw Error("QA requires an empty disposable database");
  disposable = true;
  execFileSync("npm", ["run", "seed"], { env });
  server = spawn(process.execPath, ["dist/server.js"], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("QA server timed out")), 15000);
    timeout.unref();
    server.once("error", reject);
    server.once("exit", () => reject(Error("QA server failed to start")));
    server.stdout.on("data", (data) => {
      if (data.toString().includes('"event":"ready"')) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
  await import("./browser.mjs");
} finally {
  if (server?.pid && server.exitCode === null && server.signalCode === null) {
    await new Promise(resolve => {
      server.once("exit", resolve);
      server.kill();
    });
  }
  try {
    if (disposable && mongoose.connection.name === name)
      await mongoose.connection.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
}
