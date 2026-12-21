CREATE INDEX account_feed ON supporter_updates(published DESC,id DESC) WHERE published IS NOT NULL;
--> statement-breakpoint
CREATE INDEX animal_feed ON supporter_updates(animal,published DESC,id DESC) WHERE published IS NOT NULL;
--> statement-breakpoint
DROP INDEX update_timeline;
