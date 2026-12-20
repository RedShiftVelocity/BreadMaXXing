import { NextResponse } from "next/server";
export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const err = (message: string, status = 400) =>
  NextResponse.json({ error: { message } }, { status });
export async function body(req: Request) {
  try { return await req.json(); } catch { return {}; }
}
