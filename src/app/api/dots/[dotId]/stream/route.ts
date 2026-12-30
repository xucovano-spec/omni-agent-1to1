import { sseHub } from "@/lib/sse/hub";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ dotId: string }> }
) {
  const { dotId } = await context.params;
  const lastEventIdHeader = request.headers.get("last-event-id");
  const lastEventId = lastEventIdHeader ? Number.parseInt(lastEventIdHeader, 10) : 0;

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream closed
        }
      };

      send(": connected\n\n");

      if (!Number.isNaN(lastEventId) && lastEventId > 0) {
        for (const missed of sseHub.replayAfter(lastEventId)) {
          send(`id: ${missed.id}\nevent: ${missed.type}\ndata: ${JSON.stringify(missed.data)}\n\n`);
        }
      }

      const unsubscribe = sseHub.subscribe(dotId, (evt) => {
        send(`id: ${evt.id}\nevent: ${evt.type}\ndata: ${JSON.stringify(evt.data)}\n\n`);
      });

      const keepalive = setInterval(() => {
        send(": ping\n\n");
      }, 15000);

      request.signal.addEventListener("abort", () => {
        clearInterval(keepalive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
