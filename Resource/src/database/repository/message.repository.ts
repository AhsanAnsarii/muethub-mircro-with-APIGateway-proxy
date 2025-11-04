
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Attachment, ChatMessage } from "../models/message.model.js";
import mongoose from "mongoose";

const chatMessageCommonAggregation = () => {
    return [
        {
            $lookup: {
                from: "users",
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
                            from: "users",
                            foreignField: "_id",
                            localField: "sender",
                            as: "sender",
                            pipeline: [
                                {
                                    $project: {
                                        full_name: 1,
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
                            content: 1,
                            sender: 1,
                            attachments: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                sender: { $first: "$sender" },
                reply_to: {
                    $ifNull: [
                        { $first: "$reply_to" },
                        null
                    ]
                }
            },
        },
    ];
};

class MessageRepository {


    async createMessage(sender: string, content: string, attachments: Attachment[], chat_id: string, reply_to: string) {
        try {
            return await ChatMessage.create({
                sender: new mongoose.Types.ObjectId(sender),
                content: content || "",
                chat: new mongoose.Types.ObjectId(chat_id),
                attachments,
                reply_to
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create message")
        }
    }
    async getAllMessageByChatId(
        chat_id: string,
        since: Date,
        cursor?: Date, // optional: only fetch messages before this time
        limit: number = 20
    ) {
        try {
            const matchStage: any = {
                chat: new mongoose.Types.ObjectId(chat_id),
                createdAt: { $gt: since },
            };

            // If cursor is passed, fetch messages BEFORE the cursor
            if (cursor) {
                matchStage.createdAt.$lt = cursor;
            }

            const messages = await ChatMessage.aggregate([
                { $match: matchStage },

                { $sort: { createdAt: -1 } }, // newest first

                { $limit: limit + 1 }, // fetch 1 extra to check if there's more
                ...chatMessageCommonAggregation()
            ]);

            const hasMore = messages.length > limit;
            if (hasMore) messages.pop(); // remove the extra item

            const nextCursor = hasMore ? messages[messages.length - 1].createdAt : null;

            return {
                messages,
                nextCursor,
                hasMore,
            };
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get messages with cursor-based pagination."
            );
        }
    }
    async structureMessage(message_id: string) {
        try {
            return await ChatMessage.aggregate([
                {
                    $match: {
                        _id: new mongoose.Types.ObjectId(message_id)
                    }
                },
                ...chatMessageCommonAggregation()
            ])
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to structure the message.")
        }
    }
    async findMsgById(message_id: string) {
        try {
            return await ChatMessage.findById(message_id)
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find message.")
        }
    }
    async deleteMsgById(message_id: string) {
        try {
            return await ChatMessage.findByIdAndDelete(message_id)
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete message.")
        }
    }
    async findLastMsgOfChatByChatId(chat_id: string) {
        try {
            return await ChatMessage.findOne({
                chat: chat_id
            },
                {},
                {
                    sort: {
                        createdAt: -1
                    }
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the last message of the chat.")
        }
    }
    async findMsgsByChatId(chat_id: string) {
        try {
            return await ChatMessage.find({
                chat: new mongoose.Types.ObjectId(chat_id)
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find the messages of chat.")
        }
    }
    async deleteAllMsgsByChatId(chat_id: string) {
        try {
            return await ChatMessage.deleteMany({
                chat: new mongoose.Types.ObjectId(chat_id)
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete all messages of chat.")
        }
    }

    async msgReact(message_id: string, user_id: string) {
        try {
            const message = await ChatMessage.findById(message_id)
            if (message) {
                let liked_by = message.liked_by
                if (liked_by.length > 0) {
                    let isExist = false
                    liked_by.map((id) => {
                        if (id.toString() === user_id.toString()) {
                            const index = liked_by.indexOf(id)
                            liked_by.splice(index, 1)
                            isExist = true
                        }
                    })
                    if (!isExist) {
                        liked_by.push(new mongoose.Types.ObjectId(user_id))
                    }
                } else {
                    liked_by.push(new mongoose.Types.ObjectId(user_id))
                }
                message.liked_by = liked_by
            }
            const updatedMessage = await message?.save()
            return updatedMessage
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to react message.")
        }
    }

}
export {
    MessageRepository
}