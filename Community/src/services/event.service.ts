// All the business logic will be here

import { EventRepository } from "../database/index.js";
import { Types } from "mongoose";
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import logger from "../utils/logger.js";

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

class EventService {
    public eventRepository: EventRepository;

    constructor() {
        this.eventRepository = new EventRepository();
    }

    async createEvent(inputs: eventInputs) {
        try {
            return await this.eventRepository.createEvent(inputs);
        } catch (error) {
            this.handleError(error, "Unable to create event.");
        }
    }

    async getAllEvents() {
        try {
            return await this.eventRepository.getAllEvents();
        } catch (error) {
            this.handleError(error, "Unable to fetch all events.");
        }
    }

    async getEventById(event_id: string) {
        try {
            const event = await this.eventRepository.getEventById(event_id);
            if (!event) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Event not found");
            }
            return event;
        } catch (error) {
            this.handleError(error, "Unable to fetch event by ID.");
        }
    }

    async getEventsByCommunity(community_id: string) {
        try {
            return await this.eventRepository.getEventsByCommunity(community_id);
        } catch (error) {
            this.handleError(error, "Unable to fetch community events.");
        }
    }

    async updateEvent(event_id: string, updateData: Partial<eventInputs>) {
        try {
            const updated = await this.eventRepository.updateEvent(event_id, updateData);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Event not found or not updated");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update event.");
        }
    }

    async deleteEvent(event_id: string) {
        try {
            const deleted = await this.eventRepository.deleteEvent(event_id);
            if (!deleted) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Event not found or already deleted");
            }
            return deleted;
        } catch (error) {
            this.handleError(error, "Unable to delete event.");
        }
    }

    async updateEventStatus(event_id: string, status: boolean) {
        try {
            const updated = await this.eventRepository.updateEventStatus(event_id, status);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Event not found or status not updated");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update event status.");
        }
    }

    async updateRegistrationLink(event_id: string, link: string) {
        try {
            const updated = await this.eventRepository.updateRegistrationLink(event_id, link);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Event not found or registration link not updated");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update event registration link.");
        }
    }

    async getUpcomingEvents() {
        try {
            return await this.eventRepository.getUpcomingEvents();
        } catch (error) {
            this.handleError(error, "Unable to fetch upcoming events.");
        }
    }

    async getPastEvents() {
        try {
            return await this.eventRepository.getPastEvents();
        } catch (error) {
            this.handleError(error, "Unable to fetch past events.");
        }
    }

    private handleError(error: unknown, defaultMessage: string): never {
        if (error instanceof APIError) {
            logger.error("EventService error", { meta: error.message });
            throw error;
        } else if (error instanceof Error) {
            logger.error("EventService error", { meta: error.message });
            throw new APIError("Internal Error", STATUS_CODES.INTERNAL_ERROR, error.message || defaultMessage);
        } else {
            throw new APIError("Internal Error", STATUS_CODES.INTERNAL_ERROR, defaultMessage);
        }
    }
}

export { EventService };
