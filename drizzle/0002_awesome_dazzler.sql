CREATE TABLE `voice_exercise_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`targetWord` varchar(128) NOT NULL,
	`targetPhonemes` varchar(256),
	`transcription` text,
	`score` int,
	`feedbackJson` text,
	`audioKey` varchar(512),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `voice_exercise_attempts_id` PRIMARY KEY(`id`)
);
