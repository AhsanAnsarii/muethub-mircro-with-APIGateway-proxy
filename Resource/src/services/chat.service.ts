// All the business logic will be here

import mongoose from "mongoose";
import { ChatRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";



class ChatService {
    public chatRepository: ChatRepository

    constructor() {
        this.chatRepository = new ChatRepository()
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
    async getChatById(chat_id:string) {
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
            const participants = [user_id, receiver_id]
            const admin = [user_id]
            const chat = await this.chatRepository.createChat("One on one chat", false, participants,admin)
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
    async createGroupChat(name: string, participants: string[], user_id: string) {
        try {

            const admin=[user_id]
            participants.push(user_id)
            const chat = await this.chatRepository.createChat(name, true, participants,admin)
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
    async getChatByChatIdAndUserId(chat_id: string,user_id:string) {
        try {
            const chat = await this.chatRepository.findChatByChatIdAndUserId(chat_id,user_id)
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
    async renameGroupChat(chat_id: string, name: string,user_id:string) {
        try {
             const groupChat = await this.chatRepository.findGroupChatByChatId(chat_id)
            if (!groupChat) {
                throw new APIError("API Error",STATUS_CODES.NOT_FOUND, "Group chat does not exist.")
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
    async deleteChat(chat_id: string,user_id:string) {
        try {
            const chat = await this.chatRepository.findChatById(chat_id)
            if (!chat) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist.")
            }
            return await this.chatRepository.upsertDeleteTimestamp(chat_id,user_id)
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
    async joinGroupChat(chat_id: string,user_id: string,asAdmin:boolean=false) {
        try {
            return await this.chatRepository.addUserToChat(chat_id,user_id,asAdmin)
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

    async getAllChats(user_id:string){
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
    async updateLastMsgOfChat(chat_id:string,last_message_id:string){
        try {
            return await this.chatRepository.updateLastMsgByChatId(chat_id,last_message_id)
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



}
export {
    ChatService
}