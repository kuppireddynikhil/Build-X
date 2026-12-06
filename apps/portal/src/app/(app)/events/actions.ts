"use server";

import { authActionClient } from "@buildx/auth/actions";
import { audit } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { AppError } from "@buildx/utils";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const eventIdSchema = z.object({
  eventId: z.uuid(),
});

export const registerForEventAction = authActionClient
  .metadata({ actionName: "events.register" })
  .inputSchema(eventIdSchema)
  .action(async ({ parsedInput: { eventId }, ctx: { access } }) => {
    const supabase = await createClient();

    const { data: event, error: eventErr } = await supabase
      .from("events")
      .select(
        "id, slug, status, ends_at, capacity, registration_opens_at, registration_closes_at, registration_url",
      )
      .eq("id", eventId)
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle();

    if (eventErr) throw eventErr;
    if (!event) throw new AppError("NOT_FOUND", "This event is no longer available.");
    if (event.registration_url) {
      throw new AppError("VALIDATION", "Please complete registration via the external event link.");
    }

    const now = Date.now();
    if (new Date(event.ends_at).getTime() < now) {
      throw new AppError("VALIDATION", "This event has already ended.");
    }
    if (event.registration_opens_at && new Date(event.registration_opens_at).getTime() > now) {
      throw new AppError("VALIDATION", "Registration for this event has not opened yet.");
    }
    if (event.registration_closes_at && new Date(event.registration_closes_at).getTime() < now) {
      throw new AppError("VALIDATION", "Registration for this event is closed.");
    }

    let targetStatus: "registered" | "waitlisted" = "registered";
    if (event.capacity !== null) {
      const { count } = await supabase
        .from("event_registrations")
        .select("id", { count: "exact", head: true })
        .eq("event_id", eventId)
        .in("status", ["registered", "attended"]);
      if ((count ?? 0) >= event.capacity) {
        targetStatus = "waitlisted";
      }
    }

    const { data: existing } = await supabase
      .from("event_registrations")
      .select("id, status")
      .eq("event_id", eventId)
      .eq("profile_id", access.userId)
      .maybeSingle();

    if (existing) {
      if (existing.status === "registered" || existing.status === "attended") {
        return { status: existing.status };
      }
      const { error: updateErr } = await supabase
        .from("event_registrations")
        .update({ status: targetStatus })
        .eq("id", existing.id)
        .eq("profile_id", access.userId);
      if (updateErr) throw updateErr;
    } else {
      const { error: insertErr } = await supabase.from("event_registrations").insert({
        event_id: eventId,
        profile_id: access.userId,
        status: targetStatus,
      });
      if (insertErr) throw insertErr;
    }

    await audit({
      access,
      action: "event.registered",
      entityType: "event",
      entityId: eventId,
      after: { status: targetStatus },
    });

    revalidatePath("/events");
    revalidatePath(`/events/${event.slug}`);
    return { status: targetStatus };
  });

export const cancelRegistrationAction = authActionClient
  .metadata({ actionName: "events.cancelRegistration" })
  .inputSchema(eventIdSchema)
  .action(async ({ parsedInput: { eventId }, ctx: { access } }) => {
    const supabase = await createClient();
    const { data: event } = await supabase
      .from("events")
      .select("slug")
      .eq("id", eventId)
      .maybeSingle();

    const { error } = await supabase
      .from("event_registrations")
      .update({ status: "cancelled" })
      .eq("event_id", eventId)
      .eq("profile_id", access.userId);

    if (error) throw error;

    await audit({
      access,
      action: "event.registration_cancelled",
      entityType: "event",
      entityId: eventId,
    });

    revalidatePath("/events");
    if (event?.slug) revalidatePath(`/events/${event.slug}`);
    return { status: "cancelled" as const };
  });
