import mongoose, { Types } from "mongoose";
import { Event, InterfaceEvent } from "../models/event.model.js";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";

interface eventInputs {
    event_name: string;
    mode: "online" | "offline" | "hybrid";
    is_paid?: boolean;
    description: string;
    start_date: string;
    end_date: string;
    poster?: string;
    status?: boolean;
    registeration_link?: string;
    community_id: Types.ObjectId;
}

class EventRepository {

    /** Create new event */
    async createEvent(inputs: eventInputs): Promise<InterfaceEvent | null> {
        try {
            let event = await Event.create(inputs);
            event = await event.populate("community_id", "_id community_name category logo");
            return event;
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create event.");
        }
    }

    /** Get all events */
    async getAllEvents(): Promise<InterfaceEvent[] | []> {
        try {
            return await Event.find({status:true})
                .populate("community_id", "_id community_name category logo")
                .sort({ start_date: 1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch events.");
        }
    }

    /** Get event by ID */
    async getEventById(event_id: string): Promise<InterfaceEvent | null> {
        try {
            return await Event.findById(event_id)
                .populate("community_id", "_id community_name category logo");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch event.");
        }
    }

    /** Get events by community */
    async getEventsByCommunity(community_id: string): Promise<InterfaceEvent[] | []> {
        try {
            return await Event.find({ community_id: new Types.ObjectId(community_id) })
                .populate("community_id", "_id community_name category logo")
                .sort({ start_date: 1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch community events.");
        }
    }

    /** Update event details */
    async updateEvent(event_id: string, updateData: Partial<eventInputs>): Promise<InterfaceEvent | null> {
        try {
            return await Event.findByIdAndUpdate(
                event_id,
                { $set: updateData },
                { new: true }
            ).populate("community_id", "_id community_name category logo");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update event.");
        }
    }

    /** Delete event */
    async deleteEvent(event_id: string): Promise<InterfaceEvent | null> {
        try {
            return await Event.findByIdAndDelete(event_id);
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete event.");
        }
    }

    /** Update event status (active/inactive) */
    async updateEventStatus(event_id: string, status: boolean): Promise<InterfaceEvent | null> {
        try {
            return await Event.findByIdAndUpdate(
                event_id,
                { $set: { status } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update event status.");
        }
    }

    /** Update event registration link */
    async updateRegistrationLink(event_id: string, link: string): Promise<InterfaceEvent | null> {
        try {
            return await Event.findByIdAndUpdate(
                event_id,
                { $set: { registeration_link: link } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update registration link.");
        }
    }

    /** Get upcoming events (filter by start_date >= today) */
    async getUpcomingEvents(): Promise<InterfaceEvent[] | []> {
        try {
            const today = new Date().toISOString().split("T")[0];
            return await Event.find({ start_date: { $gte: today }, status: true })
                .populate("community_id", "_id community_name category logo")
                .sort({ start_date: 1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch upcoming events.");
        }
    }

    /** Get past events (filter by end_date < today) */
    async getPastEvents(): Promise<InterfaceEvent[] | []> {
        try {
            const today = new Date().toISOString().split("T")[0];
            return await Event.find({ end_date: { $lt: today } })
                .populate("community_id", "_id community_name category logo")
                .sort({ end_date: -1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch past events.");
        }
    }

}

export {
    EventRepository
};
