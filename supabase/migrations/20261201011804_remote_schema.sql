SET local check_function_bodies = off;

ALTER TABLE "public"."trips"
  DROP CONSTRAINT "trips_valid_date_range";

CREATE TABLE "public"."budget_entries" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "trip_id"    uuid                     NOT NULL,
  "user_id"    uuid                     NOT NULL,
  "category"   text                     NOT NULL,
  "amount"     numeric(10,2)            NOT NULL,
  "currency"   text                     NOT NULL DEFAULT 'USD'::text,
  "note"       text,
  "entry_date" date,
  "created_at" timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  "updated_at" timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT "budget_entries_non_negative_amount" CHECK ((amount >= (0)::numeric)),
  CONSTRAINT "budget_entries_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."budget_entries"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."checklist_items" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "trip_id"      uuid                     NOT NULL,
  "user_id"      uuid                     NOT NULL,
  "label"        text                     NOT NULL,
  "category"     text,
  "is_completed" boolean                  NOT NULL DEFAULT false,
  "sort_order"   integer                  NOT NULL DEFAULT 0,
  "created_at"   timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  "updated_at"   timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT "checklist_items_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."checklist_items"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."itinerary_items" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "trip_id"    uuid                     NOT NULL,
  "user_id"    uuid                     NOT NULL,
  "title"      text                     NOT NULL,
  "location"   text,
  "category"   text,
  "start_time" timestamp with time zone NOT NULL,
  "end_time"   timestamp with time zone,
  "notes"      text,
  "sort_order" integer                  NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  "updated_at" timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT "itinerary_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "itinerary_items_valid_time_range" CHECK (((end_time IS NULL) OR (end_time >= start_time)))
);

ALTER TABLE "public"."itinerary_items"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."notifications" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    uuid                     NOT NULL,
  "title"      text                     NOT NULL,
  "message"    text                     NOT NULL,
  "type"       text                     NOT NULL DEFAULT 'info'::text,
  "is_read"    boolean                  NOT NULL DEFAULT false,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "notifications_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."notifications"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."trusted_contacts" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"       text                     NOT NULL,
  "phone"      text                     NOT NULL,
  "email"      text                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "trusted_contacts_email_check" CHECK (((char_length(TRIM(BOTH FROM email)) >= 3) AND (char_length(TRIM(BOTH FROM email)) <= 254))),
  CONSTRAINT "trusted_contacts_name_check" CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100))),
  CONSTRAINT "trusted_contacts_phone_check" CHECK (((char_length(TRIM(BOTH FROM phone)) >= 1) AND (char_length(TRIM(BOTH FROM phone)) <= 40))),
  CONSTRAINT "trusted_contacts_pkey" PRIMARY KEY (id),
  "user_id"    uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."trusted_contacts"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."trusted_contacts" FROM "anon";

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
      split_part(COALESCE(NEW.email, ''), '@', 1)
    ),
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'avatar_url'), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'picture'), '')
    )
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name),
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    updated_at = timezone('utc'::text, now());

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$function$;

ALTER TABLE "public"."budget_entries"
  ADD CONSTRAINT "budget_entries_trip_id_fkey" FOREIGN KEY (trip_id) REFERENCES public.trips(id) ON DELETE CASCADE;

ALTER TABLE "public"."budget_entries"
  ADD CONSTRAINT "budget_entries_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."checklist_items"
  ADD CONSTRAINT "checklist_items_trip_id_fkey" FOREIGN KEY (trip_id) REFERENCES public.trips(id) ON DELETE CASCADE;

ALTER TABLE "public"."checklist_items"
  ADD CONSTRAINT "checklist_items_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."itinerary_items"
  ADD CONSTRAINT "itinerary_items_trip_id_fkey" FOREIGN KEY (trip_id) REFERENCES public.trips(id) ON DELETE CASCADE;

ALTER TABLE "public"."itinerary_items"
  ADD CONSTRAINT "itinerary_items_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."notifications"
  ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."trips"
  ADD CONSTRAINT "trips_valid_date_range" CHECK (((end_date IS NULL) OR (start_date IS NULL) OR (end_date >= start_date)));

CREATE INDEX idx_budget_entries_trip_date ON public.budget_entries USING btree (trip_id, entry_date DESC);

CREATE INDEX idx_budget_entries_trip_id ON public.budget_entries USING btree (trip_id);

CREATE INDEX idx_budget_entries_user_id ON public.budget_entries USING btree (user_id);

CREATE INDEX idx_checklist_items_trip_id ON public.checklist_items USING btree (trip_id);

CREATE INDEX idx_checklist_items_trip_sort ON public.checklist_items USING btree (trip_id, sort_order);

CREATE INDEX idx_checklist_items_user_id ON public.checklist_items USING btree (user_id);

CREATE INDEX idx_itinerary_items_trip_id ON public.itinerary_items USING btree (trip_id);

CREATE INDEX idx_itinerary_items_trip_start ON public.itinerary_items USING btree (trip_id, start_time);

CREATE INDEX idx_itinerary_items_user_id ON public.itinerary_items USING btree (user_id);

CREATE INDEX idx_profiles_email ON public.profiles USING btree (email);

CREATE INDEX idx_trips_user_id ON public.trips USING btree (user_id);

CREATE INDEX idx_trips_user_start_date ON public.trips USING btree (user_id, start_date DESC);

CREATE INDEX notifications_user_id_idx ON public.notifications USING btree (user_id);

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER set_budget_entries_updated_at
  BEFORE UPDATE ON public.budget_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_checklist_items_updated_at
  BEFORE UPDATE ON public.checklist_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_itinerary_items_updated_at
  BEFORE UPDATE ON public.itinerary_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_trips_updated_at
  BEFORE UPDATE ON public.trips
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Users can delete their own budget entries." ON "public"."budget_entries"
  FOR DELETE
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can insert their own budget entries." ON "public"."budget_entries"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = budget_entries.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can update their own budget entries." ON "public"."budget_entries"
  FOR UPDATE
  TO PUBLIC
  USING ((auth.uid() = user_id))
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = budget_entries.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can view their own budget entries." ON "public"."budget_entries"
  FOR SELECT
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own checklist items." ON "public"."checklist_items"
  FOR DELETE
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can insert their own checklist items." ON "public"."checklist_items"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = checklist_items.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can update their own checklist items." ON "public"."checklist_items"
  FOR UPDATE
  TO PUBLIC
  USING ((auth.uid() = user_id))
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = checklist_items.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can view their own checklist items." ON "public"."checklist_items"
  FOR SELECT
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own itinerary items." ON "public"."itinerary_items"
  FOR DELETE
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can insert their own itinerary items." ON "public"."itinerary_items"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = itinerary_items.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can update their own itinerary items." ON "public"."itinerary_items"
  FOR UPDATE
  TO PUBLIC
  USING ((auth.uid() = user_id))
  WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.trips t
  WHERE ((t.id = itinerary_items.trip_id) AND (t.user_id = auth.uid()))))));

CREATE POLICY "Users can view their own itinerary items." ON "public"."itinerary_items"
  FOR SELECT
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own notifications" ON "public"."notifications"
  FOR INSERT
  TO PUBLIC
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own notifications" ON "public"."notifications"
  FOR UPDATE
  TO PUBLIC
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can view their own notifications" ON "public"."notifications"
  FOR SELECT
  TO PUBLIC
  USING ((auth.uid() = user_id));

CREATE POLICY "Users can insert their own profile." ON "public"."profiles"
  FOR INSERT
  TO PUBLIC
  WITH CHECK ((auth.uid() = id));

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."budget_entries" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."budget_entries" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."budget_entries" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."budget_entries" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checklist_items" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."checklist_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checklist_items" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checklist_items" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."itinerary_items" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."itinerary_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."itinerary_items" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."itinerary_items" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notifications" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."notifications" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notifications" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notifications" TO "service_role";

REVOKE ALL ON TABLE "public"."trusted_contacts" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."trusted_contacts" TO "authenticated";

REVOKE ALL ON TABLE "public"."trusted_contacts" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."trusted_contacts" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."trusted_contacts" TO "service_role";

ALTER TABLE "public"."trusted_contacts"
  ADD CONSTRAINT "trusted_contacts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX trusted_contacts_user_id_idx ON public.trusted_contacts USING btree (user_id);

CREATE POLICY "Add own trusted contacts" ON "public"."trusted_contacts"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((( SELECT auth.uid() AS uid) = user_id));

CREATE POLICY "Delete own trusted contacts" ON "public"."trusted_contacts"
  FOR DELETE
  TO "authenticated"
  USING ((( SELECT auth.uid() AS uid) = user_id));

CREATE POLICY "Edit own trusted contacts" ON "public"."trusted_contacts"
  FOR UPDATE
  TO "authenticated"
  USING ((( SELECT auth.uid() AS uid) = user_id))
  WITH CHECK ((( SELECT auth.uid() AS uid) = user_id));

CREATE POLICY "View own trusted contacts" ON "public"."trusted_contacts"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT auth.uid() AS uid) = user_id));

