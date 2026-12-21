CREATE TABLE "settlement_reports" (
	"day" date PRIMARY KEY NOT NULL,
	"checked" timestamp with time zone NOT NULL,
	"provider" text NOT NULL,
	"booked" text NOT NULL,
	"issues" jsonb NOT NULL
);
