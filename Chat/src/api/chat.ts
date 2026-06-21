import { Express, NextFunction, Response } from "express"
import { ChatService } from "../services/chat.service.js"
import { asyncHandler } from "../utils/asyncHandler.js"
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js"
import { APIError, STATUS_CODES, ValidationError } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { MessageService } from "../services/message.service.js"
import logger from "../utils/logger.js"
import { emitSocketEvent } from "../sockets/index.js"
import { ChatEventEnum } from "../utils/constants.js"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import { chatIDSchema, createGroupSchema, groupNameSchema, messageIDSchema, participantIDSchema, receiverIDSchema, sendMessageSchema, uploadAttachmentFileSchema } from "./validationSchemas/index.js"
import { s3, uploadCloudflare } from "../utils/R2Cloudflare.js"
import { Attachment } from "../database/models/message.model.js"
import { ZodError } from "zod"
import { Types } from "mongoose"
import { DeleteObjectCommand } from "@aws-sdk/client-s3"
import { R2_BUCKET } from "../config/index.js"
import { Channel } from "amqplib"
import { subscribeMessage } from "../utils/event-publisher.js"

export const chatApi = (app: Express,channel:Channel) => {

   const chatService = new ChatService()
   subscribeMessage(channel,chatService)
   const messageService = new MessageService()

   app.get("/get-all",
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {

         try {
            const chats = await chatService.getAllChats(String(req.user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, chats || [], "Successfully fetched the user chats.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.post("/create/:receiver_id",
      validateRequestParams(receiverIDSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { receiver_id } = req.params
         try {
            // check if it's a valid receiver.
            // const receiver = await userService.getCurrentUser(receiver_id)
            // if (!receiver) {
            //    return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Receiver does not exist."))
            // }

            // if (String(receiver._id) === String(req.user_id)) {
            //    return next(new APIError("API Error", STATUS_CODES.BAD_REQUEST, "You cannot chat with yourself."))
            // }

            const existingChat = await chatService.getOneOnOneChat(receiver_id, String(req.user_id))

            logger.info("existing chat ", { meta: { existingChat } })

            if (existingChat.length) {
               // if we find the chat that means user already has created a chat.

               return res
                  .status(STATUS_CODES.OK)
                  .json(
                     new ApiResponse(STATUS_CODES.OK, existingChat[0] || [], "Successfully retrieved the chat.")
                  )
            }

            // if not we need to create a new one on one chat.
            const newChat = await chatService.createOneOnOneChat(receiver_id, req.user_id as string)

            // structure the chat as per the common aggregation to keep the consistency
            const createdChat = await chatService.structureChat(String(newChat?._id))

            const payload = createdChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // logic to emit socket event about the new chat added to the participants
            payload.participants?.forEach((participant: any) => {
               if (participant._id?.toString() === req.user_id?.toString()) return // don't emit the event for the logged in use as he is the one who is initiating the chat

               // emit event to other participants with new chat as a payload
               emitSocketEvent(
                  req,
                  participant._id?.toString(),
                  ChatEventEnum.NEW_CHAT_EVENT,
                  payload
               )
            });

            return res
               .status(STATUS_CODES.CREATED)
               .json(
                  new ApiResponse(STATUS_CODES.CREATED, payload, "Successfully created the chat.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.post("/create-group",
      validateRequestBody(createGroupSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { name, participants = [] } = req.body
         try {

            const groupChat = await chatService.createGroupChat(name, participants, req.user_id as string)
            // structure the chat.
            const chat = await chatService.structureChat(String(groupChat?._id))
            const payload = chat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // logic to emit socket event about the new chat added to the participants
            payload.participants?.forEach((participant: any) => {
               if (participant._id?.toString() === req.user_id?.toString()) return // don't emit the event for the logged in use as he is the one who is initiating the chat

               // emit event to other participants with new chat as a payload
               emitSocketEvent(
                  req,
                  participant._id?.toString(),
                  ChatEventEnum.NEW_CHAT_EVENT,
                  payload
               )
            });

            return res
               .status(STATUS_CODES.CREATED)
               .json(
                  new ApiResponse(STATUS_CODES.CREATED, payload, "Successfully created the group chat.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.get("/:chat_id",
      validateRequestParams(chatIDSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         try {

            const result = await chatService.getChatDetails(chat_id)
            const chat = result[0]
            if (!chat) {
               return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Group chat does not exist."))
            }

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, chat, "Successfully fetched the chat detail.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.patch("/group/:chat_id",
      validateRequestParams(chatIDSchema),
      validateRequestBody(groupNameSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         const { name } = req.body
         try {

            const updatedGroupChat = await chatService.renameGroupChat(chat_id, name, req.user_id as string)
            const groupChat = await chatService.structureChat(String(updatedGroupChat?._id))
            const payload = groupChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // logic to emit socket event about the rename group chat to the participants
            payload.participants?.forEach((participant: any) => {
               // emit event to all the participants with updated chat as a payload
               emitSocketEvent(
                  req,
                  participant._id?.toString(),
                  ChatEventEnum.UPDATE_GROUP_NAME_EVENT,
                  payload
               )
            });

            return res
               .status(STATUS_CODES.CREATED)
               .json(
                  new ApiResponse(STATUS_CODES.CREATED, payload, "Successfully updated the group chat name.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.post("/group/:chat_id/:participant_id",
      validateRequestParams(chatIDSchema),
      validateRequestParams(participantIDSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id, participant_id } = req.params
         try {

            const updatedGroupChat = await chatService.addNewParticipantInGroupChat(chat_id, participant_id, req.user_id as string)
            const groupChat = await chatService.structureChat(String(updatedGroupChat?._id))
            const payload = groupChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // emit new chat event to the added participant
            emitSocketEvent(req, participant_id, ChatEventEnum.NEW_CHAT_EVENT, payload);

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, payload, "Successfully added the participant in the group chat.")
               )
         } catch (error) {
            next(error)
         }

      }))
   app.post("/group/create-admin/:chat_id/:participant_id",
      validateRequestParams(chatIDSchema),
      validateRequestParams(participantIDSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id, participant_id } = req.params
         try {

            const updatedGroupChat = await chatService.addNewAdminInGroupChat(chat_id, participant_id, req.user_id as string)
            const groupChat = await chatService.structureChat(String(updatedGroupChat?._id))
            const payload = groupChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // emit new chat event to the added participant as an admin
            emitSocketEvent(req, participant_id, ChatEventEnum.NEW_CHAT_EVENT, payload);

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, payload, "Successfully added the participant as an admin  in the group chat.")
               )
         } catch (error) {
            next(error)
         }

      }))

   app.delete("/group/:chat_id/:participant_id",
      validateRequestParams(chatIDSchema),
      validateRequestParams(participantIDSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id, participant_id } = req.params
         try {

            const updatedGroupChat = await chatService.removeParticipantFromGroupChat(chat_id, participant_id, req.user_id as string)
            const groupChat = await chatService.structureChat(String(updatedGroupChat?._id))
            const payload = groupChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // emit leave chat event to the removed participant
            emitSocketEvent(req, participant_id, ChatEventEnum.LEAVE_CHAT_EVENT, payload);

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, payload, "Successfully removed the participant from group chat.")
               )
         } catch (error) {
            next(error)
         }

      }))
   app.delete("/group/remove-admin/:chat_id/:participant_id",
      validateRequestParams(chatIDSchema),
      validateRequestParams(participantIDSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id, participant_id } = req.params
         try {

            const updatedGroupChat = await chatService.removeAdminFromGroupChat(chat_id, participant_id, req.user_id as string)
            const groupChat = await chatService.structureChat(String(updatedGroupChat?._id))
            const payload = groupChat[0]
            if (!payload) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error."))
            }

            // emit leave chat event to the removed participant as an admin
            emitSocketEvent(req, participant_id, ChatEventEnum.LEAVE_CHAT_EVENT, payload);

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, payload, "Successfully removed the participant as an admin from group chat.")
               )
         } catch (error) {
            next(error)
         }

      }))
   app.delete("/group/remove/:chat_id",
      validateRequestParams(chatIDSchema),
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         try {

            const deletedGroupChat = await chatService.deleteGroupChat(chat_id, req.user_id as string)
            await messageService.deleteCascadeChatMessages(String(deletedGroupChat?._id))

            // logic to emit socket event about the group chat deleted to the participants
            deletedGroupChat?.participants?.forEach((participant) => {
               if (participant?.toString() === req.user_id?.toString()) return; // don't emit the event for the logged in use as he is the one who is deleting

               // emit event to other participants with left chat as a payload
               emitSocketEvent(
                  req,
                  participant.toString(),
                  ChatEventEnum.LEAVE_CHAT_EVENT,
                  deletedGroupChat
               );
            });

            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, {}, "Successfully deleted the chat.")
               )
         } catch (error) {
            next(error)
         }

      }))
   // app.delete("/chats/remove/:chat_id",
   //    validateRequestParams(chatIDSchema),
   //    verifyJWT,
   //    asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
   //       const { chat_id } = req.params
   //       try {

   //          const deletedChat = await chatService.deleteOneOnOneChat(chat_id)
   //          await messageService.deleteCascadeChatMessages(String(deletedChat?._id))

   //          const otherParticipant = deletedChat?.participants?.find(
   //             (participant) => participant?._id.toString() !== req.user_id?.toString() // get the other participant in chat for socket
   //          );
   //          const user_id = otherParticipant?._id.toString() as string

   //          // emit event to other participant with left chat as a payload
   //          emitSocketEvent(
   //             req,
   //             user_id,
   //             ChatEventEnum.LEAVE_CHAT_EVENT,
   //             deletedChat
   //          );

   //          return res
   //             .status(STATUS_CODES.OK)
   //             .json(
   //                new ApiResponse(STATUS_CODES.OK, {}, "Successfully deleted the chat.")
   //             )
   //       } catch (error) {
   //          next(error)
   //       }

   //    }))
   app.delete("/remove/:chat_id",
      validateRequestParams(chatIDSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         try {

            await chatService.deleteChat(chat_id, String(req.user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, {}, "Successfully deleted the chat.")
               )
         } catch (error) {
            next(error)
         }

      }))


   // Message APIs 

   app.post("/messages/:chat_id",
      verifyJWT,
      validateRequestParams(chatIDSchema),
      uploadCloudflare.single("attachments"),
      validateRequestBody(sendMessageSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const file = req.file!
         const { chat_id } = req.params
         const { content = "", reply_to = null } = req.body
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
            if (content?.trim() === "" && file === undefined) {
               return next(new ValidationError("Content or attachments is required"))
            }
            if (file) {
               const resource = await messageService.uploadResourceInBackground(file)
               attachments.push(resource)
            }

            // get the chat
            const selectChat = await chatService.getChatById(String(chat_id))
            if (!selectChat) {
               return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Chat does not exist."))
            }

            // send msg
            const message = await messageService.sendMessage(sender, String(chat_id), content, attachments, reply_to)


            // 4️⃣ Run the last-message update asynchronously
            setTimeout(async () => {
               try {
                  await chatService.updateLastMsgOfChat(chat_id, String(message._id));
               } catch (err) {
                  logger.error(`Failed to update last message for chat: ${chat_id}`, err);
               }
            }, 0);

            // 2️⃣ Structure the message for socket emission
            const structuredMsg = await messageService.structureMessage(String(message._id));
            const receivedMessage = structuredMsg[0];

            if (!receivedMessage) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Internal server error"));
            }


            // logic to emit socket event about the new message created to the other participants
            selectChat?.participants.forEach((participantObjectId) => {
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
      verifyJWT,
      validateRequestParams(chatIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         const sender = req.user_id as string
         const { cursor, limit } = req.query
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
            if (!selectChat.participants?.includes(new Types.ObjectId(sender))) {
               return next(new APIError("API Error", STATUS_CODES.BAD_REQUEST, "User is not a part of this chat."))
            }
            //Find delete timestamp for the current user
            const deleteEntry = selectChat.deleteTimestamps.find(entry =>
               entry.user_id.toString() === sender.toString()
            );
            // If no timestamp exists, show all messages
            const since = deleteEntry?.timestamp || new Date(0);

            // Fetch messages newer than delete timestamp
            const messages = await messageService.getAllMessages(String(chat_id), since, parsedCursor, parsedLimit)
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
      verifyJWT,
      validateRequestParams(messageIDSchema),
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
      verifyJWT,
      validateRequestParams(chatIDSchema),
      validateRequestParams(messageIDSchema),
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
                  setTimeout(async () => {
                     try {
                        // logic for deleting file from cloud storage.
                          message.attachments.forEach(async (attachment) => {
                           const command = new DeleteObjectCommand({
                              Bucket: R2_BUCKET!,
                              Key: attachment.file_name,
                           });
                           await s3.send(command);
                        })
                     } catch (err) {
                        logger.error(`Failed to remove resource for message:`, err);
                     }
                  }, 0);
               }
            }

            if (String(selectChat.last_message) === String(message?._id)) {
               // 4️⃣Find last message and run the last-message update asynchronously
               setTimeout(async () => {
                  try {
                     const last_message = await messageService.FindLastMessage(chat_id)
                     if(last_message)
                     await chatService.updateLastMsgOfChat(chat_id, String(last_message._id));
                  } catch (err) {
                     logger.error(`Failed to update last message for chat: ${chat_id}`, err);
                  }
               }, 0);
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