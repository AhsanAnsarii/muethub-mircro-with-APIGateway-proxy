import { Express, NextFunction, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { AuthenticatedRequest, verifyJWT } from "./middleware/auth.middleware.js"
import { s3, uploadCloudflare } from "../utils/R2Cloudflare.js"
import { APIError, STATUS_CODES, ValidationError } from "../utils/app_error.js"
import { ResourceService } from "../services/resource.service.js"
import { MessageService } from "../services/message.service.js"
import { Attachment } from "../database/models/message.model.js"
import { ChatService } from "../services/chat.service.js"
import mongoose from "mongoose"
import { ApiResponse } from "../utils/apiResponse.js"
import logger from "../utils/logger.js"
import { emitSocketEvent } from "../sockets/index.js"
import { ChatEventEnum } from "../utils/constants.js"
import { R2_BUCKET } from "../config/index.js"
import { chatIDSchema, messageIDSchema, sendMessageSchema, uploadAttachmentFileSchema } from "./validationSchemas/index.js"
import { ZodError } from "zod"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import { DeleteObjectCommand } from "@aws-sdk/client-s3"

export const messageApi = (app: Express) => {

    const resourceService = new ResourceService()
    const messageService = new MessageService()
    const chatService = new ChatService()

    app.post("/messages/:chat_id",
        validateRequestParams(chatIDSchema),
        verifyJWT,
        uploadCloudflare.single("attachments"),
        validateRequestBody(sendMessageSchema),
        asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
            const file = req.file!
            const { chat_id } = req.params
            const { content="", reply_to = null } = req.body
            const sender = req.user_id as string
            const attachments: Attachment[] = []

            if (file) {
                const result = uploadAttachmentFileSchema.safeParse({ attachments: req.file });

                if (!result.success) {
                    if (result.error instanceof ZodError) {
                        const errors = result.error.errors.map(issue => issue.message);
                        return next(new ValidationError('Invalid form data', errors));

                    }
                }
            }
            try {
                if (content?.trim() === "" && file===undefined) {
                    return next(new ValidationError("Content or attachments is required"))
                }
                if (file) {
                    const resource = await resourceService.uploadResource(sender,null,"Chat resource", file)
                    const data = {
                        url: resource.url,
                        file_name: resource.file_name
                    }
                    attachments.push(data)
                }

                // get the chat
                const selectChat = await chatService.getChatById(String(chat_id))
                if (!selectChat) {
                    return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist."))
                }
                // send msg
                const message = await messageService.sendMessage(sender, String(chat_id), content, attachments, reply_to)


                // Parallel update  last message & structure message
                const [updatedChat, structuredMsg] = await Promise.all([
                    chatService.updateLastMsgOfChat(chat_id, String(message._id)),
                    messageService.structureMessage(String(message._id))
                ]);

                // Store the aggregation result
                const receivedMessage = structuredMsg[0];

                if (!receivedMessage) {
                    return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error"));
                }


                // logic to emit socket event about the new message created to the other participants
                updatedChat?.participants.forEach((participantObjectId) => {
                    // here the chat is the raw instance of the chat in which participants is the array of object ids of users
                    // avoid emitting event to the user who is sending the message
                    if (participantObjectId.toString() === req.user_id?.toString()) return;

                    // emit the receive message event to the other participants with received message as the payload
                    emitSocketEvent(
                        req,
                        participantObjectId.toString(),
                        ChatEventEnum.MESSAGE_RECEIVED_EVENT,
                        receivedMessage
                    );
                });

                return res
                    .status(STATUS_CODES.CREATED)
                    .json(
                        new ApiResponse(STATUS_CODES.CREATED, receivedMessage || {}, "Successfully saved the message.")
                    )
            } catch (error) {
                next(error)
            }
        }))
    app.get("/messages/get-all/:chat_id",
        validateRequestParams(chatIDSchema),
        verifyJWT,
        asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
            const { chat_id } = req.params
            const sender = req.user_id as string
            const {cursor ,limit}=req.query
            const parsedCursor = cursor ? new Date(cursor as string) : undefined;
            const parsedLimit = limit ? parseInt(limit as string, 10) : 20;

            try {
                // get the chat
                const selectChat = await chatService.getChatById(String(chat_id))
                if (!selectChat) {
                    return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist."))
                }
                // only get chat messages if the logged in user is a part of chat.
                logger.info("sender", { meta: sender })
                if (!selectChat.participants?.includes(new mongoose.Types.ObjectId(sender))) {
                    return next(new APIError("API Error", STATUS_CODES.BAD_REQUEST, "User is not a part of this chat."))
                }
                //Find delete timestamp for the current user
                const deleteEntry = selectChat.deleteTimestamps.find(entry =>
                    entry.user_id.toString() === sender.toString()
                );
                // If no timestamp exists, show all messages
                const since = deleteEntry?.timestamp || new Date(0);
                
                // Fetch messages newer than delete timestamp
                const messages = await messageService.getAllMessages(String(chat_id),since,parsedCursor,parsedLimit)
                return res
                    .status(STATUS_CODES.OK)
                    .json(
                        new ApiResponse(STATUS_CODES.OK, messages || [], "Successfully fetched the messages.")
                    )
            } catch (error) {
                next(error)
            }
        }))
    app.get("/messages/react-msg/:message_id",
        validateRequestParams(messageIDSchema),
        verifyJWT,
        asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
            const { message_id } = req.params
            const user_id = req.user_id as string

            try {
                const message = await messageService.handleReactMessage(message_id, user_id)

                // const selectChat = await chatService.getChatById(String(message?.chat))

                //  // logic to emit socket event about the react message  to the other participants
                // selectChat?.participants.forEach((participantObjectId) => {
                //     // here the chat is the raw instance of the chat in which participants is the array of object ids of users
                //     // avoid emitting event to the user who is reacting the message
                //     if (participantObjectId.toString() === req.user_id?.toString()) return;
                //     // emit the react message event to the other participants frontend with react messageId as the payload
                //     emitSocketEvent(
                //         req,
                //         participantObjectId.toString(),
                //         ChatEventEnum.MESSAGE_DELETE_EVENT,
                //         message
                //     );
                // });

                // emit event using chat_id so that on frontend it will update the message
                emitSocketEvent(req, String(message?.chat), ChatEventEnum.MESSAGE_REACT_EVENT, message)

                return res
                    .status(STATUS_CODES.OK)
                    .json(
                        new ApiResponse(STATUS_CODES.OK, message || {}, "Successfully reacted on message.")
                    )
            } catch (error) {
                next(error)
            }
        }))
    app.delete("/messages/:chat_id/:message_id",
        validateRequestParams(chatIDSchema),
        validateRequestParams(messageIDSchema),
        verifyJWT,
        asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
            const { chat_id, message_id } = req.params
            const user_id = req.user_id as string
            try {
                // get the chat
                const selectChat = await chatService.getChatByChatIdAndUserId(chat_id, user_id)
                if (!selectChat) {
                    return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist."))
                }
                const message = await messageService.deleteMessage(chat_id, message_id, user_id)

                if (message !== null) {
                    if (message.attachments.length > 0) {
                        // logic for deleting file from cloud storage.
                        message.attachments.forEach(async (attachment) => {
                            const resource = await resourceService.deleteResourceByFileName(attachment.file_name)
                            // Delete from R2
                            // 2. Delete from R2 (v3 SDK)
                                       const command = new DeleteObjectCommand({
                                          Bucket: R2_BUCKET!,
                                          Key: resource.file_name,
                                       });
                           
                                       await s3.send(command);
                        })
                    }
                }

                if (String(selectChat.last_message) === String(message?._id)) {
                    const last_message = await messageService.FindLastMessage(chat_id)
                    await chatService.updateLastMsgOfChat(chat_id, String(last_message?._id))
                }

                // logic to emit socket event about the message deleted  to the other participants
                selectChat.participants.forEach((participantObjectId) => {
                    // here the chat is the raw instance of the chat in which participants is the array of object ids of users
                    // avoid emitting event to the user who is deleting the message
                    if (participantObjectId.toString() === req.user_id?.toString()) return;
                    // emit the delete message event to the other participants frontend with delete messageId as the payload
                    emitSocketEvent(
                        req,
                        participantObjectId.toString(),
                        ChatEventEnum.MESSAGE_DELETE_EVENT,
                        message
                    );
                });

                return res
                    .status(STATUS_CODES.OK)
                    .json(
                        new ApiResponse(STATUS_CODES.OK, message, "Successfully deleted the message.")
                    )
            } catch (error) {
                next(error)
            }
        }))
}