import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { ForumService } from "../services/forum.service.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js"
import { Types } from "mongoose"
import { validateRequestBody, validateRequestParams, validateRequestQuery } from "./middleware/validation.middleware.js"
import { answer_idSchema, answerBodySchema, chatbotDataIdSchema, chatBotQuestionSchema, question_idSchema, questionPaginationSchema, questionQuerySchema, questionReviewSchema, questionSchema, replySchema, uploadChatBotDataSchema } from "./validationSchemas/index.js"
import { generateAnswer } from "../chatbot/chatbot-service.js"
import { v4 as uuidv4 } from 'uuid';
import { Channel } from "amqplib"
import { subscribeMessage } from "../utils/event-publisher.js"


export const forumApi = (app: Express,channel:Channel) => {

   const forumService = new ForumService()
   subscribeMessage(channel,forumService)

   // Anonymous user submits a question  
   app.post(
      "/questions/submit",
      validateRequestBody(questionSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { body, auther_name, tags } = req.body
         try {
            const question = await forumService.uploadQuestion(body, auther_name, tags)
            return res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(STATUS_CODES.CREATED, question, "Successfully uploaded the question."))
         } catch (error) {
            next(error)
         }
      }))
   // List all approved questions 
   app.get(
      "/questions",
      validateRequestQuery(questionQuerySchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const page = Number(req.query.page) || 1;
         const limit = Number(req.query.limit) || 10;

         const tagsRaw = req.query.tags;

         const tags: string[] = Array.isArray(tagsRaw)
            ? tagsRaw.map(tag => String(tag))
            : typeof tagsRaw === "string"
               ? tagsRaw.split(",").map(tag => tag.trim())
               : [];

         try {
            const result = await forumService.getAllApprovedQuestions(page, limit, tags)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched all the questions."))
         } catch (error) {
            next(error)
         }
      })
   )
   //  Get specific question details with answers
   app.get(
      "/questions/details/:question_id",
      validateRequestParams(question_idSchema),
      validateRequestQuery(questionPaginationSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { question_id } = req.params
         const { cursor, limit } = req.query
         const parsedCursor = cursor ? new Date(cursor as string) : undefined;
         const parsedLimit = limit ? parseInt(limit as string, 10) : 20;
         try {
            const questionDetails = await forumService.getQuestionDetails(question_id, parsedLimit, parsedCursor)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, questionDetails, "Successfully get the question details."))
         } catch (error) {
            next(error)
         }
      })
   )

   // react to question
   app.get(
      "/questions/react-question/:question_id",
      validateRequestParams(question_idSchema),
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { question_id } = req.params
         try {
            const question = await forumService.handleReactQuestion(question_id, String(req.user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, question, "Successfully reacted on question."))
         } catch (error) {
            next(error)
         }
      })
   )


   // List unapproved questions
   app.get(
      "/admin/questions/pending",
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const questions = await forumService.getAllPendingQuestions()
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, questions, "Successfully fetched all the pending questions."))
         } catch (error) {
            next(error)
         }
      })
   )
   // Approve or reject a question   
   app.post(
      "/admin/questions/manage-status",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestBody(questionReviewSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { question_id, status } = req.body
         try {
            const question = await forumService.manageQuestionStatus(question_id, status)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, question, "Successfully updated the status of question."))
         } catch (error) {
            next(error)
         }
      })
   )
   // Delete a question 
   app.delete(
      "/admin/questions/:question_id",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(question_idSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { question_id } = req.params
         try {
            const question = await forumService.deleteQuestion(question_id)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, question, "Successfully deleted the question."))
         } catch (error) {
            next(error)
         }
      })
   )

   //Add answer to an approved question 
   app.post(
      "/answers/submit",
      verifyJWT,
      validateRequestBody(replySchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { question_id, body, nested_reply_to } = req.body

         try {
            const answer = await forumService.submitAnswer(question_id, body, new Types.ObjectId(req.user_id), nested_reply_to)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, answer, "Successfully submitted the answer."))
         } catch (error) {
            next(error)
         }
      })
   )
   //View user’s answers 
   app.get(
      "/answers/my",
      verifyJWT,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         try {
            const answers = await forumService.getUserAnswers(String(req.user_id),)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, answers, "Successfully get all the answers."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Edit user’s answer  
   app.put(
      "/answers/:answer_id",
      verifyJWT,
      validateRequestParams(answer_idSchema),
      validateRequestBody(answerBodySchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { answer_id } = req.params
         const { body } = req.body
         try {
            const answer = await forumService.updateAnswer(answer_id, body)
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, answer, "Successfully updated the answer."))
         } catch (error) {
            next(error)
         }
      })
   )
   // Delete user’s answer 
   app.delete(
      "/answers/:answer_id",
      verifyJWT,
      validateRequestParams(answer_idSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { answer_id } = req.params
         const user_id = req.user_id
         try {
            const answer = await forumService.deleteAnswer(answer_id, String(user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, answer, "Successfully deleted the answer."))
         } catch (error) {
            next(error)
         }
      })
   )
   // react to answer
   app.get(
      "/answers/react-answer/:answer_id",
      verifyJWT,
      validateRequestParams(answer_idSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { answer_id } = req.params
         try {
            const answer = await forumService.handleReactAnswer(answer_id, String(req.user_id))
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, answer || {}, "Successfully reacted on answer."))
         } catch (error) {
            next(error)
         }
      })
   )

   app.post("/chat",
      validateRequestBody(chatBotQuestionSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const { question } = req.body;
            const reply = await generateAnswer(question);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, { reply }, "Successful chat."))
         } catch (err) {
            next(err)
         }
      }));

   // Upload
   app.post("/admin/upload-data",
      verifyJWT,
      authorizeRoles("admin", "user"),
      validateRequestBody(uploadChatBotDataSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { content } = req.body;

         const id = uuidv4(); // Auto-generate a unique ID

         try {

            const result = await forumService.addDataSet(content, id);

            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(
                  STATUS_CODES.OK,
                  result,
                  "Successfully uploaded chatbot data."
               ));
         } catch (err) {
            next(err);
         }
      }));

   // Update
   app.put("/admin/dataset/:id",
      verifyJWT,
      authorizeRoles("admin", "user"),
      validateRequestParams(chatbotDataIdSchema),
      validateRequestBody(uploadChatBotDataSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { content } = req.body;
         const { id } = req.params;


         try {
            const result = await forumService.updateDataSet(id, content);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully updated chatbot data."))
         } catch (err) {
            next(err)
         }
      }));

   // Delete
   app.delete("/admin/dataset/:id",
      verifyJWT,
      authorizeRoles("admin", "user"),
      validateRequestParams(chatbotDataIdSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const result = await forumService.deleteDataSet(req.params.id);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully deleted chatbot data."))
         } catch (err) {
            next(err)
         }
      }));

   // Paginated List
   app.get("/admin/dataset",
      verifyJWT,
      authorizeRoles("admin", "user"),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const page = Number(req.query.page || 1);
         const limit = Number(req.query.limit || 10);

         try {
            const result = await forumService.getAllDataSets(page, limit);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the chatbot data."))
         } catch (err) {
            next(err)
         }
      }));


   app.get("/admin/dataset/:id",
      verifyJWT,
      authorizeRoles("admin", "user"),
      validateRequestParams(chatbotDataIdSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

         try {
            const result = await forumService.getDataSetById(req.params.id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the chatbot data."))
         } catch (err) {
            next(err)
         }
      }));

}