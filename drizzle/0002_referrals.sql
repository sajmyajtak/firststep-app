CREATE TABLE `program_suggestions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`name` text NOT NULL,
	`url` text,
	`bonus` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `referral_code_reports` (
	`code_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`code_id`) REFERENCES `referral_codes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `referral_code_reports_uq` ON `referral_code_reports` (`code_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `referral_code_reports_user_idx` ON `referral_code_reports` (`user_id`);--> statement-breakpoint
CREATE TABLE `referral_code_uses` (
	`offer_id` text NOT NULL,
	`user_id` text NOT NULL,
	`code_id` text NOT NULL,
	`reported` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`code_id`) REFERENCES `referral_codes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `referral_code_uses_uq` ON `referral_code_uses` (`offer_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `referral_code_uses_code_idx` ON `referral_code_uses` (`code_id`);--> statement-breakpoint
CREATE TABLE `referral_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`user_id` text NOT NULL,
	`code` text,
	`url` text,
	`status` text DEFAULT 'active' NOT NULL,
	`reports` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `referral_codes_user_offer_uq` ON `referral_codes` (`user_id`,`offer_id`);--> statement-breakpoint
CREATE INDEX `referral_codes_offer_idx` ON `referral_codes` (`offer_id`,`status`);--> statement-breakpoint
ALTER TABLE `offers` ADD `service_bonus` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `offers` ADD `service_bonus_note` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `offers` ADD `referral_code` text;--> statement-breakpoint
ALTER TABLE `offers` ADD `allow_community_codes` integer DEFAULT false NOT NULL;