import { createServer } from "node:http";
import { prisma } from "./db.ts";

const DoorState = {
  OPEN: 'open',
  CLOSED: 'closed'
} as const;

type DoorStateValue =
  typeof DoorState[keyof typeof DoorState];

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "GET" && req.url === "/health") {
    res.statusCode = 200;
    return res.end(JSON.stringify({ status: "ok" }));
  }

  if (req.method === 'GET' && req.url === '/garage/status') {
    const events = await prisma.garage_events.findFirst({
      orderBy: {
        created_at: 'desc',
      },
    });
    res.statusCode = 200;
    return res.end(JSON.stringify({ status: 'ok', "events": events, timestamp: new Date() }));
  }

  if (req.method === 'GET' && req.url === '/garage/events') {
    try {
      const events = await prisma.garage_events.findMany({
        take: 10,
        orderBy: [
          { created_at: { sort: 'desc', nulls: 'last' } },
          { id: 'desc' },
        ],
      });

      res.statusCode = 200;
      return res.end(JSON.stringify({ events }));
    } catch (err) {
      console.error(err);

      res.statusCode = 500;
      return res.end(JSON.stringify({ error: 'Server error' }));
    }
  }

  if (req.method === 'POST' && req.url === '/garage/events') {
    const body: Buffer[] = [];

    req.on('error', err => {
      console.error(err);

      if (res.destroyed || res.writableEnded) return;

      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Request failed' }));
    });

    req.on('data', chunk => {
      body.push(chunk);
    });

    req.on('end', async () => {
      if (res.destroyed || res.writableEnded) return;

      const bodyString = Buffer.concat(body).toString('utf8');
      let bodyJson: unknown;

      try {
        bodyJson = JSON.parse(bodyString);
      } catch (err) {
        console.error(err);

        res.statusCode = 400;
        return res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }

      const door =
        typeof bodyJson === 'object' &&
          bodyJson !== null &&
          'door' in bodyJson
          ? bodyJson.door
          : undefined;

      if (door !== DoorState.OPEN && door !== DoorState.CLOSED) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: 'Invalid input' }));
      }
      console.log("DOOR: ", door);
      await prisma.garage_events.create({
        data: {
          door: door,
        }
      });

      res.statusCode = 200;
      res.end(JSON.stringify({
        status: 'ok',
        door: door
      }));
    });

    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Unknown Route" }));
});



server.listen(3000, "0.0.0.0", () => {
  console.log("Garage API listening on port 3000");
});
