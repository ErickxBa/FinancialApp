import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError } from "@backend/repositories/supabase.server";

export function jsonOk<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status });
}

export function handleControllerError(err: unknown) {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }

  if (err instanceof ZodError) {
    const message =
      err.issues[0]?.message ?? "Los datos enviados no son válidos.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const message =
    err instanceof Error ? err.message : "Error interno del servidor.";
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("El cuerpo JSON de la solicitud es inválido.");
  }
}
