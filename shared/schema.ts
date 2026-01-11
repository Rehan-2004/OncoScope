import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for simple auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username").unique().notNull(),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Patient profiles with medical information
export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  age: integer("age"),
  gender: varchar("gender"),
  height: decimal("height", { precision: 5, scale: 2 }), // in cm
  weight: decimal("weight", { precision: 5, scale: 2 }), // in kg
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// MRI scans and analysis results
export const mriScans = pgTable("mri_scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  scanDate: timestamp("scan_date").defaultNow(),
  tumorType: varchar("tumor_type"), // e.g., "Glioma", "Meningioma", "Pituitary"
  tumorGrade: varchar("tumor_grade"), // e.g., "Grade I", "Grade II", etc.
  tumorSize: decimal("tumor_size", { precision: 5, scale: 2 }), // in cm
  confidence: decimal("confidence", { precision: 5, scale: 2 }), // AI confidence %
  analysisComplete: boolean("analysis_complete").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Health reminders
export const healthReminders = pgTable("health_reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  title: text("title").notNull(),
  type: varchar("type").notNull(), // "medication", "hydration", "diet", "rest", "exercise"
  time: varchar("time"), // e.g., "9:00 AM", "Every 2 hours"
  frequency: varchar("frequency"), // "daily", "weekly", "as_needed"
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat messages with AI assistant
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  message: text("message").notNull(),
  isFromPatient: boolean("is_from_patient").notNull(),
  contextData: jsonb("context_data"), // Additional context for AI responses
  createdAt: timestamp("created_at").defaultNow(),
});

// Educational resources
export const educationalResources = pgTable("educational_resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content").notNull(),
  category: varchar("category").notNull(), // tumor type: "glioma", "meningioma", "pituitary", or general: "support", "treatment"
  resourceType: varchar("resource_type").default("article"), // "article", "video", "external_link", "support_group"
  videoUrl: text("video_url"), // YouTube or other video embed URL
  externalUrl: text("external_url"), // Link to external medical resources
  source: varchar("source"), // e.g., "Mayo Clinic", "NIH", "ABTA"
  readingTime: integer("reading_time"), // in minutes
  iconClass: varchar("icon_class"), // Font Awesome icon class
  thumbnailUrl: text("thumbnail_url"), // Thumbnail image for videos
  createdAt: timestamp("created_at").defaultNow(),
});

// Motivational messages
export const motivationalMessages = pgTable("motivational_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  message: text("message").notNull(),
  category: varchar("category").notNull(), // "encouragement", "progress", "strength"
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const insertUserSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});
export type InsertUser = z.infer<typeof insertUserSchema>;

export const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});
export type LoginData = z.infer<typeof loginSchema>;

export const insertPatientSchema = z.object({
  userId: z.string(),
  age: z.number().min(1).max(120),
  gender: z.string().min(1),
  height: z.string().min(1),
  weight: z.string().min(1),
});
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;

export const insertMriScanSchema = createInsertSchema(mriScans).omit({
  id: true,
  createdAt: true,
});
export type InsertMriScan = z.infer<typeof insertMriScanSchema>;
export type MriScan = typeof mriScans.$inferSelect;

export const insertHealthReminderSchema = createInsertSchema(healthReminders).omit({
  id: true,
  createdAt: true,
});
export type InsertHealthReminder = z.infer<typeof insertHealthReminderSchema>;
export type HealthReminder = typeof healthReminders.$inferSelect;

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

export type EducationalResource = typeof educationalResources.$inferSelect;
export type MotivationalMessage = typeof motivationalMessages.$inferSelect;
