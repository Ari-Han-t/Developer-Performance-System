import { db, usersTable, type User } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request, Response } from "express";

export async function getUserById(id: string): Promise<User | null> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id));
  return user ?? null;
}

export async function requireUser(
  req: Request,
  res: Response,
): Promise<User | null> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const user = await getUserById(req.user.id);
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return null;
  }
  return user;
}
