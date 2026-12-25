export async function GET() {
  return Response.json({
    ok: true,
    name: "legopie-studio",
    mode: process.env.LEGOPIE_PROFILE ?? "local",
    version: "0.0.0",
  });
}
