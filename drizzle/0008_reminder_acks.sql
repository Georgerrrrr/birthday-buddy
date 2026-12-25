CREATE TABLE `reminder_acks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loved_one_id` integer NOT NULL,
	`birthday_date` text NOT NULL,
	`channel` text DEFAULT '' NOT NULL,
	`seen_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`loved_one_id`) REFERENCES `loved_ones`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reminder_ack_once` ON `reminder_acks` (`loved_one_id`,`birthday_date`);