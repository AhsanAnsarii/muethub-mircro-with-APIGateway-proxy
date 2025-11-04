import { Cursor, Types } from "mongoose";
import { Attachment } from "../database/models/message.model.js";
import { MessageRepository } from "../database/repository/message.repository.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import logger from "../utils/logger.js";
import { R2_BUCKET, R2_BUCKET_PUBLIC_DOMAIN } from "../config/index.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "../utils/R2Cloudflare.js";

class MessageService {

    public msgRepository: MessageRepository
    constructor() {
        this.msgRepository = new MessageRepository()
    }


    async uploadResourceInBackground(file: Express.Multer.File) {
    const cleanKey = `${Date.now()}_${file.originalname.replace(/\s+/g, "_")}`;
    const url = `${R2_BUCKET_PUBLIC_DOMAIN}/${encodeURIComponent(cleanKey)}`;

    // Prepare upload parameters
    const uploadParams = {
        Bucket: R2_BUCKET!,
        Key: cleanKey,
        Body: file.buffer,
        ContentType: file.mimetype,
    };

    // ⚡ Fire-and-forget upload
    (async () => {
        try {
            const command = new PutObjectCommand(uploadParams);
            await s3.send(command);
            console.log(`✅ Background upload completed: ${cleanKey}`);
        } catch (err) {
            console.error(`❌ Background upload failed for ${cleanKey}:`, err);
            // optional: retry logic, or store in a queue
        }
    })();

    // Immediately return the key and URL
    return { url, file_name:cleanKey };
}

    async getAllMessages(chat_id: string, since: Date, cursor ?: Date, limit ?: number) {
    try {
        return await this.msgRepository.getAllMessageByChatId(chat_id, since, cursor, limit)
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
    async sendMessage(sender: string, chat_id: string, content: string, attachments: Attachment[], reply_to: string) {
    try {
        return await this.msgRepository.createMessage(sender, content, attachments, chat_id, reply_to)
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
    async deleteMessage(chat_id: string, message_id: string, user_id: string) {
    try {
        const message = await this.msgRepository.findMsgById(message_id)
        if (!message) {
            throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Message does not exist.")
        }
        if (message.sender.toString() !== user_id.toString()) {
            throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You can’t delete this message because you’re not the sender.")
        }
        return await this.msgRepository.deleteMsgById(message_id)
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
    async FindLastMessage(chat_id: string) {
    try {
        return await this.msgRepository.findLastMsgOfChatByChatId(chat_id)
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
    async handleReactMessage(message_id: string, user_id: string) {
    try {
        return await this.msgRepository.msgReact(message_id, user_id)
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
    async structureMessage(message_id: string) {
    try {
        return await this.msgRepository.structureMessage(message_id)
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
    async deleteCascadeChatMessages(chat_id: string) {
    try {

        const messages = await this.msgRepository.findMsgsByChatId(chat_id)

        let attachments: any;
        attachments = attachments.concat(...messages.map((message) => { return message.attachments }))
        //todo remove files from cloud storage

        await this.msgRepository.deleteAllMsgsByChatId(chat_id)
        return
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
    MessageService
}