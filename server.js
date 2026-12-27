import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isValidSchedule } from "./scheduling.js";
import { optimizePost } from "./content.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const schedulesFile = path.join(root, "schedules.json");

async function readSchedules() {
  try { return JSON.parse(await readFile(schedulesFile, "utf8")); }
  catch { return []; }
}

async function saveSchedules(schedules) {
  await writeFile(schedulesFile, JSON.stringify(schedules, null, 2));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body ? JSON.parse(body) : {};
}

async function updateDueSchedules() {
  const schedules = await readSchedules();
  let changed = false;
  const now = Date.now();
  for (const schedule of schedules) {
    if (schedule.status === "scheduled" && new Date(schedule.scheduledAt).getTime() <= now) {
      schedule.status = "published";
      changed = true;
    }
  }
  if (changed) await saveSchedules(schedules);
}

setInterval(() => updateDueSchedules().catch(() => {}), 30000);

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  response.setHeader("Content-Type", "application/json");

  if (url.pathname === "/api/content/optimize" && request.method === "POST") {
    try {
      const input = await readJson(request);
      if (!input.title || !input.platform) {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: "Titulo e plataforma sao obrigatorios" }));
        return;
      }
      response.end(JSON.stringify(optimizePost(input)));
    } catch {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: "Nao foi possivel otimizar a postagem" }));
    }
    return;
  }

  if (url.pathname === "/api/schedules") {
    if (request.method === "GET") {
      await updateDueSchedules();
      response.end(JSON.stringify(await readSchedules()));
      return;
    }

    if (request.method === "POST") {
      try {
        const schedule = await readJson(request);
        if (!isValidSchedule(schedule)) {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: "Dados de agendamento invalidos" }));
          return;
        }
        const schedules = await readSchedules();
        const created = {
          id: randomUUID(),
          ...schedule,
          status: "scheduled",
          createdAt: new Date().toISOString()
        };
        schedules.push(created);
        await saveSchedules(schedules);
        response.statusCode = 201;
        response.end(JSON.stringify(created));
      } catch {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: "JSON invalido" }));
      }
      return;
    }
  }

  if (url.pathname.startsWith("/api/schedules/") && request.method === "DELETE") {
    const id = decodeURIComponent(url.pathname.split("/").pop());
    const schedules = await readSchedules();
    const remaining = schedules.filter(schedule => schedule.id !== id);
    if (remaining.length === schedules.length) {
      response.statusCode = 404;
      response.end(JSON.stringify({ error: "Agendamento nao encontrado" }));
      return;
    }
    await saveSchedules(remaining);
    response.statusCode = 204;
    response.end();
    return;
  }

  response.setHeader("Content-Type", "text/plain");
  const requested = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const file = path.resolve(root, requested);

  if (!file.startsWith(root + path.sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  try {
    const body = await readFile(file);
    const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json" };
    response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(port, () => console.log(`Viral Account Analyzer: http://localhost:${port}`));
