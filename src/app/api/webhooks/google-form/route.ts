import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "External webhook triggers are disabled in this release.",
    },
    { status: 503 }
  );
}