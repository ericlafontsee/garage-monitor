import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

type GarageEvent = {
  id: number;
  door: "open" | "closed";
  created_at: string | null;
};

type GarageStatusResponse = {
  status: "ok";
  events: GarageEvent | null;
  timestamp: string;
};

const mockStatus: GarageStatusResponse = {
  status: "ok",
  events: {
    id: 10,
    door: "closed",
    created_at: "2026-12-22T11:01:44.606Z",
  },
  timestamp: "2026-12-22T11:02:00.000Z",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/New_York",
});

function formatTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return dateFormatter.format(date);
}

function HomePage() {
  return (
    <main>
      <h1>Garage Monitor</h1>

      <GarageStatusCard event={mockStatus.events} />
    </main>
  );
}

type GarageStatusCardProps = {
  event: GarageEvent | null;
};

function GarageStatusCard({ event }: GarageStatusCardProps) {
  const formattedTimestamp = formatTimestamp(event?.created_at);

  return (
    <section>
      <h2>Garage Door</h2>
      <p>{event?.door.toUpperCase() ?? "unknown"}</p>
      {formattedTimestamp && <p>{formattedTimestamp}</p>}
    </section>
  );
}
