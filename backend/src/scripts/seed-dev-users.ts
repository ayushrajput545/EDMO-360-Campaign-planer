import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";

const developmentUsers = [
  {
    name: "Marketing Demo",
    email: "marketing@connected.example.edu",
    password: "MarketingDemo!2026",
    role: "MARKETING",
  },
  {
    name: "Admissions Demo",
    email: "admissions@connected.example.edu",
    password: "AdmissionsDemo!2026",
    role: "ADMISSIONS",
  },
] as const;

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Development seed script cannot run in production");
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");
  await mongoose.connect(databaseUrl);
  for (const entry of developmentUsers) {
    const password = await bcrypt.hash(entry.password, 12);
    await User.updateOne(
      { email: entry.email },
      {
        $setOnInsert: {
          name: entry.name,
          email: entry.email,
          password,
          role: entry.role,
        },
      },
      { upsert: true },
    );
  }

  console.log("Development demo users seeded");
  process.exit(0);
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
