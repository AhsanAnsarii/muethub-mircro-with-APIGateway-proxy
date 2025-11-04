import { Express, NextFunction, Response } from "express"
import { ChatService } from "../services/chat.service.js"
import { asyncHandler } from "../utils/asyncHandler.js"
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { UserService } from "../services/user.service.js"
import { MessageService } from "../services/message.service.js"
import logger from "../utils/logger.js"
import { emitSocketEvent } from "../sockets/index.js"
import { ChatEventEnum } from "../utils/constants.js"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import { chatIDSchema, createGroupSchema, groupNameSchema, participantIDSchema, receiverIDSchema } from "./validationSchemas/index.js"

export const chatApi = (app: Express) => {

   const chatService = new ChatService()
   const userService = new UserService()
   const messageService = new MessageService()

   app.get("/chats/get-all",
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

   app.post("/chats/create/:receiver_id",
      validateRequestParams(receiverIDSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { receiver_id } = req.params
         try {
            // check if it's a valid receiver.
            const receiver = await userService.getCurrentUser(receiver_id)
            if (!receiver) {
               return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "Receiver does not exist."))
            }

            if (String(receiver._id) === String(req.user_id)) {
               return next(new APIError("API Error", STATUS_CODES.BAD_REQUEST, "You cannot chat with yourself."))
            }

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

   app.post("/chats/create-group",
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

   app.get("/chats/:chat_id",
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

   app.patch("/chats/group/:chat_id",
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

   app.post("/chats/group/:chat_id/:participant_id",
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
   app.post("/chats/group/create-admin/:chat_id/:participant_id",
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

   app.delete("/chats/group/:chat_id/:participant_id",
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
   app.delete("/chats/group/remove-admin/:chat_id/:participant_id",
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
   app.delete("/chats/group/remove/:chat_id",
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
               if (participant._id?.toString() === req.user_id?.toString()) return; // don't emit the event for the logged in use as he is the one who is deleting

               // emit event to other participants with left chat as a payload
               emitSocketEvent(
                  req,
                  participant._id?.toString(),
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
   app.delete("/chats/remove/:chat_id",
      validateRequestParams(chatIDSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { chat_id } = req.params
         try {

             await chatService.deleteChat(chat_id,String(req.user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK,{}, "Successfully deleted the chat.")
               )
         } catch (error) {
            next(error)
         }

      }))

}