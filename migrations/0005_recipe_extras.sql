ALTER TABLE `post_translations` ADD `yield_unit` text;--> statement-breakpoint
ALTER TABLE `post_translations` ADD `equipment_json` text;--> statement-breakpoint
ALTER TABLE `post_translations` ADD `tips_json` text;--> statement-breakpoint
ALTER TABLE `post_translations` ADD `storage_note` text;--> statement-breakpoint
ALTER TABLE `post_translations` ADD `serving_note` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `related_post_ids_json` text;