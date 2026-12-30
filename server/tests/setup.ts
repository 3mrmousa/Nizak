import dotenv from "dotenv";

const url = dotenv.config({ path: ".env.test" }).parsed?.TEST_DATABASE_URL;

if (!url) throw new Error("Missing test database URL");

const dbURL = new URL(url);

if (
  dbURL.hostname !== "localhost" ||
  dbURL.port !== "5544" ||
  dbURL.pathname !== "/nizak_test"
) {
  throw new Error("Unsafe test database URL");
}

process.env.DATABASE_URL = url;