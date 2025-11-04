import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { decryptMessage, encryptMessage } from "../../utils/crypto.js";
import { Attachment, Message } from "../models/message.model.js";
import mongoose from "mongoose";

// === 🔍 Aggregation Helper ===
const chatMessageCommonAggregation = () => {
    return [
        {
            $lookup: {
                from: "usercaches",
                foreignField: "_id",
                localField: "sender",
                as: "sender",
                pipeline: [
                    {
                        $project: {
                            full_name: 1,
                            profile_url: 1,
                            ms_email: 1,
                        },
                    },
                ],
            },
        },
        {
            $lookup: {
                from: "messages",
                foreignField: "_id",
                localField: "reply_to",
                as: "reply_to",
                pipeline: [
                    {
                        $lookup: {
                            from: "usercaches",
                            foreignField: "_id",
                            localField: "sender",
                            as: "sender",
                            pipeline: [
                                {
                                    $project: {
                                        full_name: 1,
                                        profile_url: 1,
                                        ms_email: 1,
                                    },
                                },
                            ],
                        },
                    },
                    {
                        $addFields: {
                            sender: { $first: "$sender" },
                        },
                    },
                    {
                        $project: {
                            encrypted_content: 1,
                            sender: 1,
                            attachments: 1,
                        },
                    },
                ],
            },
        },
        {
            $addFields: {
                sender: { $first: "$sender" },
                reply_to: { $ifNull: [{ $first: "$reply_to" }, null] },
            },
        },
    ];
};

class MessageRepository {
    // 📨 CREATE MESSAGE — Encrypt before saving
    async createMessage(sender: string, content: string, attachments: Attachment[], chat_id: string, reply_to: string | null) {
        try {
            const encryptedContent = encryptMessage(content || "");
            return await Message.create({
                sender: new mongoose.Types.ObjectId(sender),
                encrypted_content: encryptedContent,
                chat: new mongoose.Types.ObjectId(chat_id),
                attachments,
                reply_to: reply_to ? new mongoose.Types.ObjectId(reply_to) : null,
            });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create message");
        }
    }

    // 💬 GET ALL MESSAGES — Decrypt after reading
    async getAllMessageByChatId(chat_id: string, since: Date, cursor?: Date, limit: number = 20) {
        try {
            const matchStage: any = {
                chat: new mongoose.Types.ObjectId(chat_id),
                createdAt: { $gt: since },
            };

            if (cursor) {
                matchStage.createdAt.$lt = cursor;
            }

            const messages = await Message.aggregate([
                { $match: matchStage },
                { $sort: { createdAt: -1 } },
                { $limit: limit + 1 },
                ...chatMessageCommonAggregation(),
            ]);

            // 🔓 Decrypt messages
            const decryptedMessages = messages.map(msg => ({
                ...msg,
                encrypted_content: decryptMessage(msg.encrypted_content),
            }));

            const hasMore = decryptedMessages.length > limit;
            if (hasMore) decryptedMessages.pop();

            const nextCursor = hasMore ? decryptedMessages[decryptedMessages.length - 1].createdAt : null;

            return { messages: decryptedMessages, nextCursor, hasMore };
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get messages with cursor-based pagination.");
        }
    }

    // 📦 STRUCTURE MESSAGE — Decrypt after aggregation
    async structureMessage(message_id: string) {
        try {
            const result = await Message.aggregate([
                { $match: { _id: new mongoose.Types.ObjectId(message_id) } },
                ...chatMessageCommonAggregation(),
            ]);

            if (!result.length) return [];
            result[0].encrypted_content = decryptMessage(result[0].encrypted_content);
            return result;
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to structure the message.");
        }
    }

    // 🧭 FIND / DELETE / REACT remain unchanged
    async findMsgById(message_id: string) {
        try {
            const msg = await Message.findById(message_id);
            if (msg) msg.encrypted_content = decryptMessage(msg.encrypted_content);
            return msg;
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find message.");
        }
    }

    async deleteMsgById(message_id: string) {
        try {
            return await Message.findByIdAndDelete(message_id);
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete message.");
        }
    }

    async findLastMsgOfChatByChatId(chat_id: string) {
        try {
            const msg = await Message.findOne({ chat: chat_id }, {}, { sort: { createdAt: -1 } });
            if (msg) msg.encrypted_content = decryptMessage(msg.encrypted_content);
            return msg;
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find last message.");
        }
    }

    async findMsgsByChatId(chat_id: string) {
        try {
            const msgs = await Message.find({ chat: new mongoose.Types.ObjectId(chat_id) });
            return msgs.map(m => ({ ...m.toObject(), encrypted_content: decryptMessage(m.encrypted_content) }));
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find chat messages.");
        }
    }

    async deleteAllMsgsByChatId(chat_id: string) {
        try {
            return await Message.deleteMany({ chat: new mongoose.Types.ObjectId(chat_id) });
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete all chat messages.");
        }
    }

    async msgReact(message_id: string, user_id: string) {
        try {
            const message = await Message.findById(message_id);
            if (message) {
                let liked_by = message.liked_by || [];
                const index = liked_by.findIndex(id => id.toString() === user_id.toString());
                if (index >= 0) liked_by.splice(index, 1);
                else liked_by.push(new mongoose.Types.ObjectId(user_id));
                message.liked_by = liked_by;
                await message.save();
            }
            return message;
        } catch {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to react to message.");
        }
    }
}

export { MessageRepository };
