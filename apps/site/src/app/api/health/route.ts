export async function GET() {
  return Response.json({
    mode: process.env.LEGOPIE_PROFILE ?? "local",
    name: "legopie-studio",
    ok: true,
    version: "0.0.0",
  })
}
