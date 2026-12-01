export const ROLES = ["OWNER", "PROJECT_MANAGER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

/** Plain-English role names shown in the app. */
export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  PROJECT_MANAGER: "Project Manager",
  ADMIN: "Admin / Bookkeeper",
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role as Role] ?? role;
}
