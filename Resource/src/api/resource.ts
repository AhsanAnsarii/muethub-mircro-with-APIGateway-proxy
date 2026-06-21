import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { ResourceService } from "../services/resource.service.js"
import { s3, uploadCloudflare } from "../utils/R2Cloudflare.js"
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { R2_BUCKET } from "../config/index.js"
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js"
import { STATUS_CODES, ValidationError } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import logger from "../utils/logger.js"
import { contentFlagSchema, contentIdSchema, department_idSchema, deptIdAndFileNameSchema, deptIdAndResourceIdSchema, file_nameSchema, resourceSchema, uploadResourceFileSchema } from "./validationSchemas/index.js"
import { ZodError } from "zod"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import { Types } from "mongoose";
import { ModerationService } from "../services/moderation.service.js";
import { Channel } from "amqplib";
import { subscribeMessage } from "../utils/event-publisher.js";

interface uploadRequest extends Request {
   user_id?: string;
   file?: Express.Multer.File
}
export const resourceApi = (app: Express,channel:Channel) => {

   const resourceService = new ResourceService()
   subscribeMessage(channel,resourceService)
   const moderationService = new ModerationService()
   app.post("/upload",
      verifyJWT,
      authorizeRoles("admin", "subadmin", "user"),
      uploadCloudflare.single("resource_file"),
      validateRequestBody(resourceSchema),
      asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
         const file = req.file!;
         const user_id = req.user_id as string
         const { description, department_id } = req.body;

         const result = uploadResourceFileSchema.safeParse({ resource_file: req.file });

         if (!result.success) {
            if (result.error instanceof ZodError) {
               const errors = result.error.errors.map(issue => issue.message);
               return next(new ValidationError('Invalid form data', errors));
            }
         }
         try {
            const resource = await resourceService.uploadResource(user_id, department_id, description, file)

            return res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(
                  STATUS_CODES.CREATED,
                  resource,
                  "Successfully uploaded the resource"
               ))
         } catch (error) {
            next(error)
         }

      }))

   app.get("/get/:file_name",
      verifyJWT,
      validateRequestParams(file_nameSchema),
      asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
         const { file_name } = req.params
         try {
            const result = await resourceService.getResourceByFileName(file_name)
            return res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(
                  STATUS_CODES.CREATED,
                  result,
                  "Successfully fetched the resource."
               ))
         } catch (error) {
            next(error)
         }

      }))

   app.get("/get-all", verifyJWT, asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
      const user_id = req.user_id as string
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 10;
      try {
         const result = await resourceService.getAllResourcesByUserId(user_id, page, limit)
         return res
            .status(STATUS_CODES.CREATED)
            .json(new ApiResponse(
               STATUS_CODES.CREATED,
               result,
               "Successfully fetched the resource."
            ))
      } catch (error) {
         next(error)
      }

   }))

   app.get("/dept-resource/:department_id",
      verifyJWT,
      validateRequestParams(department_idSchema),
      asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
         const { department_id } = req.params
         const page = Number(req.query.page) || 1;
         const limit = Number(req.query.limit) || 10;
         try {
            const result = await resourceService.getApprovedResourceByDeptId(department_id, page, limit)
            return res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(
                  STATUS_CODES.CREATED,
                  result,
                  "Successfully fetched the resource."
               ))
         } catch (error) {
            next(error)
         }

      }))

   app.delete("/:department_id/file/:file_name",
      verifyJWT,
      authorizeRoles("admin", "subadmin", "user"),
      validateRequestParams(deptIdAndFileNameSchema),
      asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
         const { file_name, department_id } = req.params
         try {
            // 1. Delete from your DB (custom logic)
            const resource = await resourceService.deleteResourceByFileName(file_name);

            // 2. Delete from R2 (v3 SDK)
            const command = new DeleteObjectCommand({
               Bucket: R2_BUCKET!,
               Key: resource.file_name,
            });

            await s3.send(command);

            return res.status(STATUS_CODES.OK).json(
               new ApiResponse(
                  STATUS_CODES.OK,
                  resource,
                  "Successfully deleted the resource."
               )
            );
         } catch (error) {
            next(error)
         }

      }))
   app.delete("/:department_id/id/:resource_id",
      verifyJWT,
      authorizeRoles("admin", "subadmin", "user"),
      validateRequestParams(deptIdAndResourceIdSchema),
      asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {
         const { resource_id, department_id } = req.params
         try {
            const resource = await resourceService.deleteResourceById(resource_id)
            // Delete from R2
            const command = new DeleteObjectCommand({
               Bucket: R2_BUCKET!,
               Key: resource.file_name,
            });

            await s3.send(command);
            return res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(
                  STATUS_CODES.OK,
                  resource,
                  "Successfully deleted the resource."
               ))
         } catch (error) {
            next(error)
         }

      }))


   // moderation apis

   app.get("/moderation/:content_id",
      verifyJWT,
      authorizeRoles("admin", "subadmin", "user"),
      validateRequestParams(contentIdSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { content_id } = req.params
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
      authorizeRoles("admin", "subadmin", "user"),
      validateRequestParams(department_idSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { department_id } = req.params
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
      authorizeRoles("admin", "subadmin", "user"),
      validateRequestParams(contentIdSchema),
      validateRequestBody(contentFlagSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { content_id } = req.params
         const { content_flag } = req.body
         const checked_by = req.user_id!
         try {
            const result = await moderationService.updateResourceFlag(content_id, checked_by, content_flag)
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