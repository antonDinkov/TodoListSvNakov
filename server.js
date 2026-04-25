const express = require("express");
const cors = require("cors");
const fs = require("fs/promises");
const path = require("path");
const { createTodoRouter } = require("./api");

const DATA_FILE = path.join(__dirname, "todos.json");
const DOCS_FILE = path.join(__dirname, "docs.html");

async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    // Storage is file-backed only; initialize with an empty array if missing.
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2), "utf8");
  }
}

async function readTodos() {
  const text = await fs.readFile(DATA_FILE, "utf8");
  const data = JSON.parse(text || "[]");
  return Array.isArray(data) ? data : [];
}

async function writeTodos(todos) {
  await fs.writeFile(DATA_FILE, JSON.stringify(todos, null, 2), "utf8");
}

function getNextId(todos) {
  if (todos.length === 0) {
    return 1;
  }

  return Math.max(...todos.map((t) => t.id)) + 1;
}

async function getDocsHtml(port) {
  const template = await fs.readFile(DOCS_FILE, "utf8");
  return template.replace(/__PORT__/g, String(port));
}

function createApp(port) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/", async (req, res, next) => {
    try {
      const html = await getDocsHtml(port);
      res.type("html").send(html);
    } catch (err) {
      next(err);
    }
  });

  app.use(
    "/todos",
    createTodoRouter({
      readTodos,
      writeTodos,
      getNextId,
    })
  );

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  });

  return app;
}

async function startServer() {
  const port = Number(process.env.PORT) || 3002;
  await ensureDataFile();
  const app = createApp(port);

  app.listen(port, () => {
    console.log(`TODO List API running on http://localhost:${port}`);
  });
}

module.exports = {
  startServer,
  createApp,
};
