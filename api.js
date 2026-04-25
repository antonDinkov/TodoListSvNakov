const express = require("express");

function createTodoRouter({ readTodos, writeTodos, getNextId }) {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const todos = await readTodos();
    res.json(todos);
  });

  router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const todos = await readTodos();
    const todo = todos.find((t) => t.id === id);

    if (!todo) {
      return res.status(404).json({ error: "TODO not found" });
    }

    return res.json(todo);
  });

  router.post("/", async (req, res) => {
    const { title, isCompleted } = req.body;

    if (typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({ error: "title is required and must be a non-empty string" });
    }

    const todos = await readTodos();

    const newTodo = {
      id: getNextId(todos),
      title: title.trim(),
      isCompleted: typeof isCompleted === "boolean" ? isCompleted : false,
      createdAt: new Date().toISOString(),
    };

    todos.push(newTodo);
    await writeTodos(todos);

    return res.status(201).json(newTodo);
  });

  router.patch("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { title, isCompleted } = req.body;

    if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
      return res.status(400).json({ error: "title must be a non-empty string when provided" });
    }

    if (isCompleted !== undefined && typeof isCompleted !== "boolean") {
      return res.status(400).json({ error: "isCompleted must be a boolean when provided" });
    }

    const todos = await readTodos();
    const index = todos.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "TODO not found" });
    }

    const updatedTodo = {
      ...todos[index],
      ...(title !== undefined ? { title: title.trim() } : {}),
      ...(isCompleted !== undefined ? { isCompleted } : {}),
    };

    todos[index] = updatedTodo;
    await writeTodos(todos);

    return res.json(updatedTodo);
  });

  router.delete("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const todos = await readTodos();
    const index = todos.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "TODO not found" });
    }

    const [deleted] = todos.splice(index, 1);
    await writeTodos(todos);

    return res.json({ message: "TODO deleted", deleted });
  });

  return router;
}

module.exports = {
  createTodoRouter,
};
