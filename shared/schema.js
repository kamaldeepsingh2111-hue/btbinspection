// Database schema for BTB Inspection App
// Using Drizzle ORM with PostgreSQL

import { pgTable, text, integer, serial, timestamp, jsonb, real } from 'drizzle-orm/pg-core';

// Users table for dashboard authentication
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('inspector'), // inspector, admin
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Inspections table - main inspection records
export const inspections = pgTable('inspections', {
  id: serial('id').primaryKey(),
  inspectionDate: text('inspection_date').notNull(),
  location: text('location').notNull(),
  inspector: text('inspector').notNull(),
  email: text('email').notNull(),
  
  // Scores
  scoreEnvironment: real('score_environment').notNull().default(0),
  scoreProduct: real('score_product').notNull().default(0),
  scoreService: real('score_service').notNull().default(0),
  scoreOverall: real('score_overall').notNull().default(0),
  
  // Full answers stored as JSON for flexibility
  answers: jsonb('answers').notNull(),
  
  // Metadata
  submittedAt: timestamp('submitted_at').notNull().defaultNow(),
  userId: integer('user_id').references(() => users.id),
});

// Locations table for managing franchise locations
export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  isActive: integer('is_active').notNull().default(1), // 1 = active, 0 = inactive
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
