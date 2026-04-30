import { db, usersTable, type User } from "@workspace/db";
import { eq } from "drizzle-orm";

export const SINGLETON_USER_ID = 1;

export async function getOrCreateUser(): Promise<User> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, SINGLETON_USER_ID));
  if (existing) return existing;
  const [created] = await db
    .insert(usersTable)
    .values({
      id: SINGLETON_USER_ID,
      displayName: null,
      leetcodeUsername: null,
      githubUsername: null,
      timezone: "UTC",
    })
    .returning();
  if (!created) {
    throw new Error("Failed to create singleton user");
  }
  return created;
}
