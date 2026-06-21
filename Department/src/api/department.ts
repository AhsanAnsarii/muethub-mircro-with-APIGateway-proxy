import { Express, NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DepartmentService } from "../services/department.service.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { BatchService } from "../services/batch.service.js";
import { APIError, STATUS_CODES, ValidationError } from "../utils/app_error.js";
import { AuthenticatedRequest, authorizeRoles, verifyJWT } from "./middleware/auth.middleware.js";
import { upload } from "../utils/cloudinaryUpload.js";
import logger from "../utils/logger.js";
import { UploadService } from "../services/upload.service.js";
import { batchSchema, departmentSchema, deptIdSchema, uploadFileSchema } from "./validationSchemas/index.js";
import { ZodError } from "zod";
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js";
import { publishMessage, subscribeMessage } from "../utils/event_publisher.js";
import { Channel } from "amqplib";
import { CHAT_BINDING_KEY, USER_BINDING_KEY } from "../config/index.js";

interface UploadRequest extends Request {
  file?: Express.Multer.File;
}

export const departmentApi = (app: Express,channel:Channel) => {
  const departmentService = new DepartmentService();
  subscribeMessage(channel,departmentService)
  const batchService = new BatchService();
  subscribeMessage(channel,batchService)
  const uploadService = new UploadService();

  app.post(
    "/create",
    verifyJWT,
    authorizeRoles("admin"),
    validateRequestBody(departmentSchema),
    asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const user_id = req.user_id as string
      try {
        let result = await departmentService.createDepartment(req.body);
        if (result) {
          let payload = departmentService.getEventPayload({ dept_name: result.dept_name, dept_id: String(result._id) }, "CREATE_DEPARTMENT")
          publishMessage(channel,USER_BINDING_KEY!,JSON.stringify(payload))
          payload = departmentService.getEventPayload({ dept_name: result.dept_name, dept_id: String(result._id), user_id }, "CREATE_GROUP_AND_UPDATE_DEPT_CHAT_IDS")
          publishMessage(channel,CHAT_BINDING_KEY!,JSON.stringify(payload))
        }
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, result, "Department is created successfully"));
      } catch (error) {
        logger.error("dep error",{meta:error})
        next(error);
      }
    })
  );

  app.post(
    "/update/:dept_id",
    verifyJWT,
    authorizeRoles("admin", "user"),
    validateRequestParams(deptIdSchema),
    // validateRequestBody(departmentSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { dept_id } = req.params;
      try {
        const result = await departmentService.updateDepartment(dept_id, req.body);
        const { dept_name, muet_group_id, chat_group_id } = req.body
        const payload = departmentService.getEventPayload({ dept_id, dept_name, muet_group_id, chat_group_id }, "UPDATE_DEPARTMENT")
       publishMessage(channel,USER_BINDING_KEY!,JSON.stringify(payload))
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, result, "Department is updated successfully"));
      } catch (error) {
        next(error);
      }
    })
  );

  app.delete(
    "/delete/:dept_id",
    verifyJWT,
    authorizeRoles("admin"),
    validateRequestParams(deptIdSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { dept_id } = req.params;
      try {
        const result = await departmentService.deleteDepartment(dept_id);
        const payload =await departmentService.getEventPayload({ dept_id }, "DELETE_DEPARTMENT")
        publishMessage(channel,USER_BINDING_KEY!,JSON.stringify(payload))
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, result, "Department is deleted successfully"));
      } catch (error) {
        next(error);
      }
    })
  );

  app.get(
    "/get/:dept_id",
    verifyJWT,
    authorizeRoles("admin"),
    validateRequestParams(deptIdSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { dept_id } = req.params;
      try {
        const result = await departmentService.getDeptById(dept_id);
        return res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the department"));
      } catch (error) {
        next(error);
      }
    })
  );

  app.get(
    "/get-all",
    verifyJWT,
    authorizeRoles("admin", "user"),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await departmentService.getAllDepartment();
        return res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched all the department"));
      } catch (error) {
        next(error);
      }
    })
  );

  app.post(
    "/add-batch/:dept_id",
    verifyJWT,
    authorizeRoles("admin"),
    validateRequestParams(deptIdSchema),
    validateRequestBody(batchSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { dept_id } = req.params;
      const { batch_name } = req.body;
      try {
        const batch = await batchService.createBatch(batch_name, dept_id);
        const payload =await departmentService.getEventPayload({ batch_id: String(batch._id), batch_name, dept_id }, "CREATE_BATCH")
       publishMessage(channel,USER_BINDING_KEY!,JSON.stringify(payload))
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, batch, "Batch is added in the department"));
      } catch (error) {
        next(error);
      }
    })
  );

  app.post(
    "upload-image",
    verifyJWT,
    authorizeRoles("admin", "subadmin", "user"),
    upload.single("upload_file"),
    asyncHandler(async (req: UploadRequest, res: Response, next: NextFunction) => {

      const result = uploadFileSchema.safeParse({ upload_file: req.file });

      if (!result.success) {
        if (result.error instanceof ZodError) {
          const errors = result.error.errors.map(issue => issue.message);
          return next(new ValidationError('Invalid form data', errors));
        }
      }


      try {

        if (!req.file) {
          return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "No file uploaded"));
        }

        const bufferBase64 = req.file.buffer.toString("base64");
        const base64Image = `data:${req.file.mimetype};base64,${bufferBase64}`;

        const uploaded_url = await uploadService.uploadImage(base64Image);

        if (!uploaded_url) {
          return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Failed to upload the image"));
        }

        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, { uploaded_url }, "Successfully uploaded the image."));
      } catch (error) {
        next(error);
      }
    })
  );
}