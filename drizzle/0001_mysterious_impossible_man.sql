CREATE TABLE `child_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`childName` varchar(128) NOT NULL DEFAULT 'My Child',
	`totalStars` int NOT NULL DEFAULT 0,
	`spentStars` int NOT NULL DEFAULT 0,
	`currentStreak` int NOT NULL DEFAULT 0,
	`longestStreak` int NOT NULL DEFAULT 0,
	`lastActivityDate` varchar(10),
	`exercisesCompleted` int NOT NULL DEFAULT 0,
	`avatarEmoji` varchar(8) DEFAULT '🌟',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `child_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reward_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(64) NOT NULL,
	`description` text,
	`type` enum('frame','theme') NOT NULL,
	`cost` int NOT NULL,
	`emoji` varchar(16),
	`themeColor` varchar(32),
	`sortOrder` int NOT NULL DEFAULT 0,
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `reward_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `streak_milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`milestone` int NOT NULL,
	`awardedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `streak_milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_reward_purchases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`itemId` int NOT NULL,
	`starsCost` int NOT NULL,
	`purchasedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_reward_purchases_id` PRIMARY KEY(`id`)
);
