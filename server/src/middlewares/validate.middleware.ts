import type { ZodTypeAny } from "zod";
import { asyncHandler } from "../utils/errors/asyncHandler.js";
import type { NextFunction, Request, Response } from "express";

export type ValidationSource = "body" | "query" | "params";

/**
 * Middleware factory for validating incoming request payloads using Zod schemas.
 * 
 * Supports:
 * - Composite schemas with top-level `body`, `query`, and/or `params` shapes
 * - Direct target validation fallback (default: "body", or explicitly "query" / "params")
 */
export const validate = (
  schema: ZodTypeAny,
  source: ValidationSource = "body",
) => {
  return asyncHandler(
    async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
      const isComposite =
        "shape" in schema &&
        typeof (schema as any).shape === "object" &&
        (schema as any).shape !== null &&
        ("body" in (schema as any).shape ||
          "query" in (schema as any).shape ||
          "params" in (schema as any).shape);

      if (isComposite) {
        const parsed = (await schema.parseAsync({
          body: req.body ?? {},
          query: req.query ?? {},
          params: req.params ?? {},
        })) as { body?: unknown; query?: unknown; params?: unknown };

        if (parsed.body !== undefined) {
          req.body = parsed.body;
        }

        if (parsed.query !== undefined) {
          Object.defineProperty(req, "query", {
            value: parsed.query,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        }

        if (parsed.params !== undefined) {
          Object.defineProperty(req, "params", {
            value: parsed.params,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        }
      } else {
        const targetData =
          source === "body"
            ? (req.body ?? {})
            : source === "query"
              ? (req.query ?? {})
              : (req.params ?? {});

        const parsed = await schema.parseAsync(targetData);

        if (source === "body") {
          req.body = parsed;
        } else if (source === "query") {
          Object.defineProperty(req, "query", {
            value: parsed,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        } else {
          Object.defineProperty(req, "params", {
            value: parsed,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        }
      }

      next();
    },
  );
};

export default validate;
