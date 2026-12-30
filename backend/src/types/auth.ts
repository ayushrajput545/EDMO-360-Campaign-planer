export const USER_ROLES = ["MARKETING", "ADMISSIONS"] as const;
export type UserRole = (typeof USER_ROLES)[number];

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
      };
    }
  }
}
