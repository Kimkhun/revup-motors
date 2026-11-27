import type { NextRequest } from "next/server";

export const isAdmin = (req: NextRequest) => req.headers.get("x-admin-key") === (process.env.ADMIN_KEY || "changeme");
