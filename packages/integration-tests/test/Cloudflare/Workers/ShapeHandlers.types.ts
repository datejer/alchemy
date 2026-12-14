import * as Cloudflare from "@alchemy.run/cloudflare";
import type { RpcAsync } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare/Workers";
import type { ScheduledController } from "@cloudflare/workers-types";
import type { Rpc } from "alchemy";
import * as Effect from "effect/Effect";
import * as HttpServerResponse from "effect/http/HttpServerResponse";

class ShapeWorker extends Cloudflare.Worker<ShapeWorker>()(
  "ShapeWorker",
  { main: import.meta.url, crons: ["0 * * * *"] },
  Effect.gen(function* () {
    return {
      fetch: Effect.succeed(HttpServerResponse.text("ok")),
      scheduled: (controller: ScheduledController) =>
        Effect.log(`cron at ${controller.scheduledTime}`),
      greet: (name: string) => Effect.succeed(`hello ${name}`),
    };
  }),
) {}

// Event handlers are not RPC methods on any of a Worker's caller surfaces.
export const _bindWorker = Effect.gen(function* () {
  const worker = yield* Cloudflare.Workers.bindWorker(ShapeWorker);
  const greeting: string = yield* worker.greet("sam");
  // @ts-expect-error `scheduled` handles Cron Triggers; it is not an RPC method.
  worker.scheduled;
  return greeting;
});

type Shape = Rpc.Shape<typeof ShapeWorker>;
declare const view: RpcAsync<Shape>;
export const _rpcAsync: Promise<string> = view.greet("sam");
// @ts-expect-error not an RPC method.
view.scheduled;

// On `env`, `scheduled` is the native service binding's own method, which
// runs the handler; the shape's `greet` is RPC.
declare const env: InferEnv<{ SHAPE: ShapeWorker }>;
export const _wire = env.SHAPE.greet("sam");
