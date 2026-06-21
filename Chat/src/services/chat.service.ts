// All the business logic will be here

import mongoose, { Types } from "mongoose";
import { ChatRepository, UserCacheRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import { publishMessage } from "../utils/event-publisher.js";
import { DEPARTMENT_BINDING_KEY, MUET_CHAT_ID, USER_BINDING_KEY } from "../config/index.js";
import logger from "../utils/logger.js";
import { Channel } from "amqplib";



class ChatService {
    public chatRepository: ChatRepository
    public userCacheRepository: UserCacheRepository

    constructor() {
        this.chatRepository = new ChatRepository()
        this.userCacheRepository = new UserCacheRepository()
    }

    async getOneOnOneChat(receiver_id: string, user_id: string) {
        try {
            const chat = await this.chatRepository.isOneOnOneChatExist(receiver_id, user_id)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getChatById(chat_id: string) {
        try {
            const chat = await this.chatRepository.findChatById(chat_id)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async createOneOnOneChat(receiver_id: string, user_id: string) {
        try {
            const participants = [new mongoose.Types.ObjectId(user_id), new mongoose.Types.ObjectId(receiver_id)]
            const admin = [new mongoose.Types.ObjectId(user_id)]
            const chat = await this.chatRepository.createChat("One on one chat", false, participants, admin)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async createGroupChat(name: string, participants: Types.ObjectId[], user_id: string) {
        try {

            const admin = [new mongoose.Types.ObjectId(user_id)]
            participants.push(new mongoose.Types.ObjectId(user_id))
            const chat = await this.chatRepository.createChat(name, true, participants, admin)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async structureChat(chat_id: string) {
        try {
            const chat = await this.chatRepository.structureChat(chat_id)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getChatByChatIdAndUserId(chat_id: string, user_id: string) {
        try {
            const chat = await this.chatRepository.findChatByChatIdAndUserId(chat_id, user_id)
            return chat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getChatDetails(chat_id: string) {
        try {
            return await this.chatRepository.structureChat(chat_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async renameGroupChat(chat_id: string, name: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not an admin.")
            }
            const updatedGroupChat = await this.chatRepository.updateGroupNameById(chat_id, name)
            return updatedGroupChat
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async deleteGroupChat(chat_id: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Only admin can delete the group.")
            }
            return await this.chatRepository.deleteChatById(chat_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async deleteOneOnOneChat(chat_id: string) {
        try {
            const groupChat = await this.chatRepository.findOneOnOneChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist.")
            }
            return await this.chatRepository.deleteChatById(chat_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async deleteChat(chat_id: string, user_id: string) {
        try {
            const chat = await this.chatRepository.findChatById(chat_id)
            if (!chat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist.")
            }
            return await this.chatRepository.upsertDeleteTimestamp(chat_id, user_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async joinGroupChat(chat_id: string, user_id: string, asAdmin: boolean = false) {
        try {
            return await this.chatRepository.addUserToChat(chat_id, user_id, asAdmin)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async addNewParticipantInGroupChat(chat_id: string, participant_id: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not an admin.")
            }
            if (groupChat.participants.includes(new mongoose.Types.ObjectId(participant_id))) {
                throw new APIError("API Error", STATUS_CODES.CONFLICT_OCCURED, "participant is already in a group chat.")
            }
            return await this.chatRepository.addUserToChat(chat_id, participant_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async addNewAdminInGroupChat(chat_id: string, participant_id: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not an admin.")
            }
            if (groupChat.admin.includes(new mongoose.Types.ObjectId(participant_id))) {
                throw new APIError("API Error", STATUS_CODES.CONFLICT_OCCURED, "participant is already added as an admin in a group chat.")
            }
            return await this.chatRepository.addAdmin(chat_id, participant_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async removeParticipantFromGroupChat(chat_id: string, participant_id: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not an admin.")
            }
            if (!groupChat.participants.includes(new mongoose.Types.ObjectId(participant_id))) {
                throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "participant does not exist in the group chat.")
            }
            return await this.chatRepository.removeParticipant(chat_id, participant_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async removeAdminFromGroupChat(chat_id: string, participant_id: string, user_id: string) {
        try {
            const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(user_id))) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not an admin.")
            }
            if (!groupChat.admin.includes(new mongoose.Types.ObjectId(participant_id))) {
                throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "participant does not exist as an admin in the group chat.")
            }
            return await this.chatRepository.removeAdmin(chat_id, participant_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async getAllChats(user_id: string) {
        try {
            const chats = await this.chatRepository.findChatsByUserId(user_id)
            return chats
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async updateLastMsgOfChat(chat_id: string, last_message_id: string) {
        try {
            return await this.chatRepository.updateLastMsgByChatId(chat_id, last_message_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async getEventPayload(data: any, event: string) {
        const payload = {
            event,
            data
        }
        return payload
    }


    async SubscribeEvents(payload: any, channel: Channel) {
        console.log("payload",payload)
        payload = JSON.parse(payload)
        const { event, data } = payload
        logger.info("payload", { meta: payload })
        const { chat_id, user_id, dept_name, dept_id, full_name, profile_url, ms_email } = data
        switch (event) {
            case "JOIN_GROUP_AS_ADMIN":
                this.joinGroupChat(chat_id, user_id, true)
                break;
            case "JOIN_GROUP":
                this.joinGroupChat(chat_id, user_id, false)
                break;
            case "CREATE_GROUP_AND_UPDATE_DEPT_CHAT_IDS":
                const chat = await this.createGroupChat(dept_name, [], user_id)
                const muet_chat = await this.getChatById(MUET_CHAT_ID as string)
                if (chat && muet_chat) {
                    let payload =await this.getEventPayload({ dept_id, chat_group_id: String(chat._id), muet_group_id: String(muet_chat._id) }, "UPDATE_CHAT_IDS")
                    publishMessage(channel, DEPARTMENT_BINDING_KEY!, JSON.stringify(payload))
                    payload = await this.getEventPayload({ dept_id, dept_name, chat_group_id: String(chat._id), muet_group_id: String(muet_chat._id) }, "UPDATE_DEPARTMENT")
                    publishMessage(channel, USER_BINDING_KEY!, JSON.stringify(payload))
                }
                break;
            case "USER_CREATED":
            case "USER_UPDATED":
                this.userCacheRepository.upsertUser(user_id, {
                    full_name, profile_url, ms_email
                });
                break;
            case "TEST":
                console.log("TEST app event is working inside chat service.")
                break;
            default:
                break;
        }
    }


}
export {
    ChatService
}