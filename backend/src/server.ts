import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { openDatabase } from "./db/database.js";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const app = createApp(db, config);

const server = app.listen(config.port, config.host, () => {
  console.log(
    JSON.stringify({
      event: "kineta_backend_listening",
      url: `http://${config.host}:${config.port}`,
      dbPath: config.dbPath,
    }),
  );
});

const shutdown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
