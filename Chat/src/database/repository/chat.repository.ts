import { profile } from "console";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Chat, InterfaceChat } from "../models/chat.model.js";
import mongoose, { Types } from "mongoose";
import logger from "../../utils/logger.js";
import { Type } from "@aws-sdk/client-s3";
import { decryptMessage } from "../../utils/crypto.js";


const chatCommonAggregation = () => {
    return [
        // 3️⃣ populate participants (strip secrets)
        {
            $lookup: {
                from: "usercaches",
                localField: "participants",
                foreignField: "_id",
                as: "participants",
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
                            from: "usercaches",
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


    async createChat(name: string, is_group_chat: boolean, participants: Types.ObjectId[], admin: Types.ObjectId[]): Promise<InterfaceChat | null> {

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
            const result = await Chat.aggregate([
                {
                    $match: {
                        is_group_chat: false,
                        $and: [
                            { participants: { $elemMatch: { $eq: new mongoose.Types.ObjectId(user_id) } } },
                            { participants: { $elemMatch: { $eq: new mongoose.Types.ObjectId(receiver_id) } } },
                        ],
                    },
                },
                ...chatCommonAggregation(),
            ]);

            // 🔓 Decrypt last_message if present
            result.forEach(chat => {
                if (chat.last_message?.encrypted_content) {
                    chat.last_message.encrypted_content = decryptMessage(chat.last_message.encrypted_content);
                }
            });

            return result;
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to check One-on-One chat.");
        }
    }
    async structureChat(chat_id: string) {
        try {
            const result = await Chat.aggregate([
                { $match: { _id: new mongoose.Types.ObjectId(chat_id) } },
                ...chatCommonAggregation(),
            ]);

            // 🔓 Decrypt last_message for preview
            result.forEach(chat => {
                if (chat.last_message?.encrypted_content) {
                    chat.last_message.encrypted_content = decryptMessage(chat.last_message.encrypted_content);
                }
            });

            return result;
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to structure the chat.")
        }
    }
    async findGroupChatByChatId(chat_id: string) {
        try {
            return await Chat.findOne({
                _id: new Types.ObjectId(chat_id),
                is_group_chat: true
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the group chat.")
        }
    }
    async findOneOnOneChatByChatId(chat_id: string) {
        try {
            return await Chat.findOne({
                _id: new Types.ObjectId(chat_id),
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
                { _id: new Types.ObjectId(chat_id), "deleteTimestamps.user_id": user_id },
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
                        last_message: new Types.ObjectId(last_message_id)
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
                $addToSet: { participants: new Types.ObjectId(participant_id) }
            };

            if (asAdmin) {
                updateQuery.$addToSet.admin = new Types.ObjectId(participant_id);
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
                        admin: new Types.ObjectId(participant_id)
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
                        participants: new Types.ObjectId(participant_id)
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
                        admin: new Types.ObjectId(participant_id)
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
            const result = await Chat.aggregate([
                { $match: { participants: { $elemMatch: { $eq: new Types.ObjectId(user_id) } } } },
                { $sort: { updatedAt: -1 } },
                ...chatCommonAggregation(),
            ]);

            // 🔓 Decrypt last_message content for UI
            result.forEach(chat => {
                if (chat.last_message?.encrypted_content) {
                    chat.last_message.encrypted_content = decryptMessage(chat.last_message.encrypted_content);
                }
            });

            return result;
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the chats for a user.")
        }
    }
    async findChatByChatIdAndUserId(chat_id: string, user_id: string) {
        try {
            return await Chat.findOne({
                $and: [
                    { _id: new mongoose.Types.ObjectId(chat_id) },
                    { participants: new Types.ObjectId(user_id) }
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