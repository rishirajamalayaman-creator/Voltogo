import { NextResponse } from "next/server";
import { geocodeIndiaPlace } from "@/lib/osm-stations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ error: "Enter at least 2 characters." }, { status: 400 });
  }
  const place = await geocodeIndiaPlace(q);
  if (!place) {
    return NextResponse.json({ error: "Location not found in India." }, { status: 404 });
  }
  return NextResponse.json({ place });
}
