CREATE TABLE `upload_intents` (
	`key` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`kind` text NOT NULL,
	`entity_id` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`worker_put` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `upload_intents_expiry` ON `upload_intents` (`expires_at`);