import { createServer } from "node:http";

const DoorState = Object.freeze({
  OPEN: 'open',
  CLOSED: 'closed'
});

type DoorStateValue =
  typeof DoorState[keyof typeof DoorState];

let garageState: DoorStateValue = DoorState.CLOSED;

const server = createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "GET" && req.url === "/health") {
    res.statusCode = 200;
    return res.end(JSON.stringify({ status: "ok" }));
  }

  if (req.method === 'GET' && req.url === '/garage/status') {
    res.statusCode = 200;
    return res.end(JSON.stringify({ status: 'ok', "door": garageState, timestamp: new Date() }));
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

    req.on('end', () => {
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

      garageState = door;

      res.statusCode = 200;
      res.end(JSON.stringify({
        status: 'ok',
        door: garageState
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
