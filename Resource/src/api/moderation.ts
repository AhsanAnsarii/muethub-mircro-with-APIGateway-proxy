import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { ModerationService } from "../services/moderation.service.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js"
import logger from "../utils/logger.js"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import { contentFlagSchema, contentIdSchema, department_idSchema } from "./validationSchemas/index.js"

export const moderationApi = (app: Express) => {

   const moderationService = new ModerationService()

   app.get("/moderation/:content_id",
      verifyJWT,
      authorizeRoles("admin","subadmin","user"), 
      validateRequestParams(contentIdSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { content_id }=req.params
      try {
            const result = await moderationService.getModerationContentById(content_id)
         return res
            .status(STATUS_CODES.OK)
            .json(new ApiResponse(
               STATUS_CODES.OK,
               result,
               "Successfully got the moderation content."
            ))
      } catch (error) {
         next(error)
      }
   }))
   app.get("/moderation/get-all/:department_id",
      verifyJWT,
      authorizeRoles("admin","subadmin","user"), 
      validateRequestParams(department_idSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { department_id }=req.params
      try {
            const result = await moderationService.getAllModerationContent(department_id)
         return res
            .status(STATUS_CODES.OK)
            .json(new ApiResponse(
               STATUS_CODES.OK,
               result,
               "Successfully got the moderation content."
            ))
      } catch (error) {
         next(error)
      }
   }))

   app.post("/moderation/status/:content_id",
      verifyJWT,
      authorizeRoles("admin","subadmin","user"), 
      validateRequestParams(contentIdSchema),
      validateRequestBody(contentFlagSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const { content_id }=req.params
      const {content_flag}=req.body
      const checked_by = req.user_id!
      try {
            const result = await moderationService.updateResourceFlag(content_id,checked_by,content_flag)
         return res
            .status(STATUS_CODES.OK)
            .json(new ApiResponse(
               STATUS_CODES.OK,
               result,
               "Successfully updated the status of moderation content."
            ))
      } catch (error) {
         next(error)
      }
   }))

}