-- D1 enforces ON DELETE SET NULL even during a rebuild. Restore existing event links.
CREATE TABLE __order_links AS SELECT id, order_id FROM webhook_events WHERE order_id IS NOT NULL;--> statement-breakpoint
CREATE TABLE `__new_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text NOT NULL,
	`provider_order_id` text,
	`provider_customer_id` text,
	`variant_id` text,
	`provider_variant_id` text,
	`review_reason` text,
	`charged_currency` text,
	`email` text,
	`customer_locale` text NOT NULL,
	`currency` text,
	`amount_subtotal` integer,
	`amount_tax` integer,
	`amount_total` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`last_event_name` text,
	`last_event_at` integer,
	`download_count` integer DEFAULT 0 NOT NULL,
	`max_downloads` integer DEFAULT 10 NOT NULL,
	`library_requested_at` integer,
	`paid_at` integer,
	`refunded_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `__new_orders`("id", "provider", "provider_order_id", "provider_customer_id", "variant_id", "provider_variant_id", "review_reason", "charged_currency", "email", "customer_locale", "currency", "amount_subtotal", "amount_tax", "amount_total", "status", "last_event_name", "last_event_at", "download_count", "max_downloads", "library_requested_at", "paid_at", "refunded_at", "created_at", "updated_at") SELECT "id", "provider", "provider_order_id", "provider_customer_id", "variant_id", NULL, NULL, "currency", "email", "customer_locale", "currency", "amount_subtotal", "amount_tax", "amount_total", "status", "last_event_name", "last_event_at", "download_count", "max_downloads", "library_requested_at", "paid_at", "refunded_at", "created_at", "updated_at" FROM `orders`;--> statement-breakpoint
DROP TABLE `orders`;--> statement-breakpoint
ALTER TABLE `__new_orders` RENAME TO `orders`;--> statement-breakpoint
UPDATE webhook_events SET order_id = links.order_id FROM __order_links AS links WHERE webhook_events.id = links.id;--> statement-breakpoint
DROP TABLE __order_links;--> statement-breakpoint
UPDATE orders SET review_reason = (
  SELECT error FROM webhook_events WHERE order_id = orders.id AND outcome = 'failed'
    AND (error LIKE '%variant_mismatch%' OR error LIKE '%unsupported_currency%')
  ORDER BY id DESC LIMIT 1
) WHERE status = 'paid';--> statement-breakpoint
CREATE UNIQUE INDEX `orders_provider_order_uq` ON `orders` (`provider`,`provider_order_id`);--> statement-breakpoint
CREATE INDEX `orders_status_paid_idx` ON `orders` (`status`,`paid_at`);--> statement-breakpoint
CREATE INDEX `orders_email_idx` ON `orders` (`email`);