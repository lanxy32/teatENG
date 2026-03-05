import { pgTable, serial, timestamp, text, varchar } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 尽调报告表
export const reports = pgTable("reports", {
	id: serial("id").primaryKey(),
	companyName: varchar("company_name", { length: 255 }).notNull(),
	reportTitle: varchar("report_title", { length: 500 }).notNull(),
	reportContent: text("report_content").notNull(),
	companyWebsite: varchar("company_website", { length: 500 }),
	companyIntro: text("company_intro"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
});
