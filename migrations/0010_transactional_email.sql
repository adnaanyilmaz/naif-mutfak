ALTER TABLE `orders` ADD `library_requested_at` integer;--> statement-breakpoint
CREATE INDEX `subscribers_confirm_hash_idx` ON `subscribers` (`confirm_token_hash`);--> statement-breakpoint
CREATE INDEX `subscribers_unsubscribe_hash_idx` ON `subscribers` (`unsubscribe_token_hash`);