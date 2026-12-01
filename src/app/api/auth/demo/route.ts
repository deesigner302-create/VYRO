// The original demo route granted an Owner session without authentication.
// This cannot be exposed on a public editable deployment.
export async function GET() { return new Response("Not found", { status: 404 }); }
export async function POST() { return new Response("Not found", { status: 404 }); }
