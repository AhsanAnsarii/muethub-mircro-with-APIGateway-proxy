import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { UserCache, InterfaceUserCache } from "../models/users_cache.model.js";
import logger from "../../utils/logger.js";
import { Types } from "mongoose";

// Handles all database operations for cached user data (UserCache collection)
class UserCacheRepository {

    /**
     * Create or update user cache record (Upsert)
     * Called from USER_CREATED or USER_UPDATED events
     */
    async upsertUser(user_id: string, userData: Partial<InterfaceUserCache>) {
        logger.info("Upsert user cache input", { meta: { user_id, userData } });
        try {
            return await UserCache.findOneAndUpdate(
                { _id: new Types.ObjectId(user_id) },
                { $set: userData },
                { upsert: true, new: true }
            );
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to upsert user cache."
            );
        }
    }

    /**
     * Find user by ID
     */
    async findUserById(user_id: string) {
        logger.info("Find user cache by ID", { meta: { user_id } });
        try {
            return await UserCache.findById(user_id);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find user cache by ID."
            );
        }
    }

    /**
     * Find multiple users by array of IDs
     */
    async findUsersByIds(user_ids: Types.ObjectId[]) {
        logger.info("Find users cache by IDs", { meta: { user_ids } });
        try {
            return await UserCache.find({ _id: { $in: user_ids } });
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find multiple user caches."
            );
        }
    }

    /**
     * Delete a cached user (e.g. on USER_DELETED event)
     */
    // async deleteUser(user_id: string) {
    //     logger.info("Delete user cache", { meta: { user_id } });
    //     try {
    //         return await UserCache.deleteOne({ _id: user_id });
    //     } catch (error) {
    //         throw new APIError(
    //             "API Error",
    //             STATUS_CODES.INTERNAL_ERROR,
    //             "Unable to delete user cache."
    //         );
    //     }
    // }

    /**
     * Get all cached users (optional utility)
     */
    async getAllUsers() {
        try {
            return await UserCache.find();
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to fetch all cached users."
            );
        }
    }
}

export { UserCacheRepository };
