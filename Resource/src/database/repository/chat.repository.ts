import { profile } from "console";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Chat, InterfaceChat } from "../models/chat.model.js";
import mongoose from "mongoose";
import logger from "../../utils/logger.js";


const chatCommonAggregation = () => {
    return [
        // 3️⃣ populate participants (strip secrets)
        {
            $lookup: {
                from: "users",
                localField: "participants",
                foreignField: "_id",
                as: "participants",
                pipeline: [
                    { $project: { password: 0, refresh_token: 0 } }
                ]
            }
        },

        // 4️⃣ pull the single last_message document
        {
            $lookup: {
                from: "messages",                     // <‑‑‑ USE THE REAL COLLECTION NAME
                localField: "last_message",
                foreignField: "_id",
                as: "last_message",
                pipeline: [
                    // include minimal sender info
                    {
                        $lookup: {
                            from: "users",
                            localField: "sender",
                            foreignField: "_id",
                            as: "sender",
                            pipeline: [
                                { $project: { full_name: 1, profile_url: 1, ms_email: 1 } }
                            ]
                        }
                    },
                    { $addFields: { sender: { $first: "$sender" } } }
                ]
            }
        },

        // 5️⃣ collapse the array returned by $lookup to a single object
        { $addFields: { last_message: { $first: "$last_message" } } },
        {
            $project: { deleteTimestamps: 0 }
        }
    ];
};



// Deal with database operations
class ChatRepository {


    async createChat(name: string, is_group_chat: boolean, participants: string[], admin: string[]): Promise<InterfaceChat | null> {

        logger.info("create chat input", { meta: { name, is_group_chat, participants, admin } })
        try {
            return await Chat.create({
                name,
                is_group_chat,
                participants,
                admin
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create chat.")
        }
    }
    async isOneOnOneChatExist(receiver_id: string, user_id: string) {
        try {
            return await Chat.aggregate([
                {
                    $match: {
                        is_group_chat: false,
                        $and: [
                            {
                                participants: { $elemMatch: { $eq: new mongoose.Types.ObjectId(user_id) } }
                            },
                            {
                                participants: { $elemMatch: { $eq: new mongoose.Types.ObjectId(receiver_id) } }
                            }
                        ]
                    }
                },
                ...chatCommonAggregation()
            ])
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create One on One chat.")
        }
    }

    async structureChat(chat_id: string) {
        try {
            return await Chat.aggregate([
                {
                    $match: {
                        _id: new mongoose.Types.ObjectId(chat_id)
                    }
                },
                ...chatCommonAggregation()
            ])
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to structure the chat.")
        }
    }
    async findGroupChatByChatId(chat_id: string) {
        try {
            return await Chat.findOne({
                _id: chat_id,
                is_group_chat: true
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the group chat.")
        }
    }
    async findOneOnOneChatByChatId(chat_id: string) {
        try {
            return await Chat.findOne({
                _id: chat_id,
                is_group_chat: false
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the group chat.")
        }
    }
    async upsertDeleteTimestamp(chat_id: string, user_id: string) {
        const now = new Date();
        try {

            let result = await Chat.updateOne(
                { _id: chat_id, "deleteTimestamps.user_id": user_id },
                {
                    $set: { "deleteTimestamps.$[elem].timestamp": now }
                },
                {
                    arrayFilters: [{ "elem.user_id": user_id }]
                }
            );

            if (result.matchedCount === 0) {
                result = await Chat.updateOne(
                    { _id: chat_id },
                    {
                        $push: {
                            deleteTimestamps: { user_id, timestamp: now }
                        }
                    }
                );
            }
            return
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete the chat.")
        }
    }

    async findChatById(chat_id: string) {
        try {
            return await Chat.findById(chat_id)
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the chat.")
        }
    }
    async updateGroupNameById(chat_id: string, name: string) {
        try {
            return await Chat.findByIdAndUpdate(
                chat_id,
                {
                    $set: {
                        name
                    }
                },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update the name of group.")
        }
    }
    async updateLastMsgByChatId(chat_id: string, last_message_id: string) {
        try {
            return await Chat.findByIdAndUpdate(
                chat_id,
                {
                    $set: {
                        last_message: new mongoose.Types.ObjectId(last_message_id)
                    }
                },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update the name of group.")
        }
    }
    async deleteChatById(chat_id: string) {
        try {
            return await Chat.findByIdAndDelete(chat_id)
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete the chat.")
        }
    }
    async addUserToChat(chat_id: string, participant_id: string, asAdmin: boolean = false) {
        try {
            const updateQuery: any = {
                $addToSet: { participants: participant_id }
            };

            if (asAdmin) {
                updateQuery.$addToSet.admin = participant_id;
            }

            return await Chat.findByIdAndUpdate(
                chat_id,
                updateQuery,
                { new: true }
            );
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                asAdmin
                    ? "Unable to add the participant as an Admin."
                    : "Unable to add the participant."
            );
        }
    }
     async addAdmin(chat_id: string, participant_id: string) {
        try {
            return await Chat.findByIdAndUpdate(
                chat_id,
                {
                    $addToSet: {
                        admin: participant_id
                    }
                },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to add the participant as an Admin.")
        }
    }
    async removeParticipant(chat_id: string, participant_id: string) {
        try {
            return await Chat.findByIdAndUpdate(
                chat_id,
                {
                    $pull: {
                        participants: participant_id
                    }
                },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to remove the participant.")
        }
    }
    async removeAdmin(chat_id: string, participant_id: string) {
        try {
            return await Chat.findByIdAndUpdate(
                chat_id,
                {
                    $pull: {
                        admin: participant_id
                    }
                },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to remove the participant as an admin.")
        }
    }

    async findChatsByUserId(user_id: string) {
        try {
            return await Chat.aggregate([
                {
                    $match: {
                        participants: { $elemMatch: { $eq: new mongoose.Types.ObjectId(user_id) } }
                    }
                },
                {
                    $sort: {
                        updateAt: -1
                    }
                },
                ...chatCommonAggregation()
            ])
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the chats for a user.")
        }
    }
    async findChatByChatIdAndUserId(chat_id: string, user_id: string) {
        try {
            return await Chat.findOne({
                $and: [
                    { _id: new mongoose.Types.ObjectId(chat_id) },
                    { participants: new mongoose.Types.ObjectId(user_id) }
                ]
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the chats for a user.")
        }
    }

}
export {
    ChatRepository
}