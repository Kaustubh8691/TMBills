import { NextFunction, Request, Response } from "express";
import { z, ZodTypeAny } from "zod";
import { AppError } from "../utils/AppError";

type ValidationTarget = "body" | "query" | "params";

function getFirstZodIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Validation error";
}

export function validateZod<TSchema extends ZodTypeAny>(
  schema: TSchema,
  target: ValidationTarget
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const input =
      target === "body" ? req.body : target === "query" ? req.query : req.params;

    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      next(
        new AppError(
          getFirstZodIssueMessage(parsed.error),
          400,
          "VALIDATION_ERROR"
        )
      );
      return;
    }

    // Keep Express typing simple: assign parsed data back to the request object.
    if (target === "body") {
      (req as unknown as { body: typeof parsed.data }).body = parsed.data;
    } else if (target === "query") {
      (req as unknown as { query: typeof parsed.data }).query = parsed.data;
    } else {
      (req as unknown as { params: typeof parsed.data }).params = parsed.data;
    }

    next();
  };
}

