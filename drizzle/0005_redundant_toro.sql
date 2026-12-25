ALTER TABLE `loved_ones` ADD `linked_user_id` integer REFERENCES users(id);--> statement-breakpoint
ALTER TABLE `users` ADD `birth_month` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `birth_day` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `birth_year` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `invite_code` text;--> statement-breakpoint
CREATE UNIQUE INDEX `users_invite_code_unique` ON `users` (`invite_code`);