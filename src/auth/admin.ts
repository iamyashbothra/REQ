const ADMIN_FREE_EMAILS = new Set(["yash.yb.bothra@gmail.com"]);

/**
 * Returns true for privileged owner/admin accounts that receive every feature
 * unlocked for free (all curriculum stages, all Easy/Medium/Hard coding exercises,
 * and admin-only live visitor stats).
 */
export function isAdminFreeUser(email: string | undefined | null): boolean {
  if (!email) return false;
  return ADMIN_FREE_EMAILS.has(email.trim().toLowerCase());
}
