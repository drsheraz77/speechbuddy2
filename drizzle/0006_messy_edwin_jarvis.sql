CREATE TABLE `exercise_completions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`exerciseKey` varchar(32) NOT NULL,
	`completedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `exercise_completions_id` PRIMARY KEY(`id`),
	CONSTRAINT `exercise_completion_user_key_unique` UNIQUE(`userId`,`exerciseKey`)
);
