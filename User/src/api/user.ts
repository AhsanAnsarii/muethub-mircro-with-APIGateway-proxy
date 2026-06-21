import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { UserService } from "../services/user.service.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { APIError, STATUS_CODES, ValidationError } from "../utils/app_error.js"
import { validateRequestBody } from "./middleware/validation.middleware.js"
import { msEmailSchema, otpAndmsEmailSchema, resetPasswordSchema, signInSchema, signUpSchema, uploadFileSchema, userProfileSchema } from "./validationSchemas/index.js"
import { AuthenticatedRequest, verifyCommunityLeader, verifyJWT } from "./middleware/auth.middleware.js"
import { UploadService } from "../services/upload.service.js"
import logger from "../utils/logger.js"
import { upload } from "../utils/cloudinaryUpload.js"
import { ZodError } from "zod"
import { publishMessage, subscribeMessage } from "../utils/event_publisher.js"
import { Channel } from "amqplib"
import { CHAT_BINDING_KEY, COMMUNITY_BINDING_KEY, FORUM_BINDING_KEY, RESOURCE_BINDING_KEY } from "../config/index.js"

interface uploadRequest extends Request {
  file?: Express.Multer.File
}

export const userApi = (app: Express,channel:Channel) => {

  const userService = new UserService()
  subscribeMessage(channel,userService)
  const uploadService = new UploadService()


  app.post("/signup",
    validateRequestBody(signUpSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      try {

        const user = await userService.signUp(req.body,channel)
        const payload = await userService.getEventPayload({ user_id: user?._id, full_name: user?.full_name, profile_url: user?.profile_url, ms_email: user?.ms_email }, "USER_CREATED")
        publishMessage(channel,CHAT_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,RESOURCE_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,FORUM_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,COMMUNITY_BINDING_KEY!,JSON.stringify(payload))
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(
            STATUS_CODES.CREATED,
            user,
            "Registration is successful"
          ))
      } catch (error) {
        next(error)
      }
    }))


  app.post("/login",
    validateRequestBody(signInSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const data = await userService.loginUser(req.body)
        const { access_token, refresh_token } = data
        const options = {
          httpOnly: true,
          secure: true
        }
        return res
          .status(STATUS_CODES.OK)
          .cookie("access_token", access_token, options)
          .cookie("refresh_token", refresh_token, options)
          .json(new ApiResponse(
            STATUS_CODES.OK,
            data,
            "Successfully logged In"
          ))
      } catch (error) {
        next(error)
      }
    }))

  app.get("/logout", verifyJWT, asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user_id = req.user_id
      await userService.logoutUser(String(user_id))
      const options = {
        httpOnly: true,
        secure: true
      }
      return res
        .status(STATUS_CODES.OK)
        .clearCookie("access_token", options)
        .clearCookie("refresh_token", options)
        .json(new ApiResponse(
          STATUS_CODES.OK,
          {},
          "Successfully logged out the user."
        ))
    } catch (error) {
      next(error)
    }
  }))

  app.get("/current-user", verifyJWT, asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {

    try {
      const user_id = req.user_id
      const access_token = req.access_token
      const user = await userService.getCurrentUser(String(user_id))
      return res
        .status(STATUS_CODES.OK)
        .json(new ApiResponse(STATUS_CODES.OK, { access_token, user }, "Successfully get the current user"))
    } catch (error) {
      next(error)
    }
  }))

  app.put("/update-profile",
    verifyJWT,
    validateRequestBody(userProfileSchema),
    asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {

      try {
        const user_id = req.user_id
        const user = await userService.updateProfile({ user_id, ...req.body })
        const payload = await userService.getEventPayload({ user_id, full_name: user?.full_name, profile_url: user?.profile_url, ms_email: user?.ms_email }, "USER_UPDATED")
        //  const resolvedPayload = await payload;
    //  logger.info("payload",{meta:resolvedPayload})
        publishMessage(channel,CHAT_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,RESOURCE_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,FORUM_BINDING_KEY!,JSON.stringify(payload))
        publishMessage(channel,COMMUNITY_BINDING_KEY!,JSON.stringify(payload))
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, user, "Successfully updated the user profile."))
      } catch (error) {
        next(error)
      }
    }))


  app.post("/upload-image",
    verifyJWT,
    upload.single("upload_file"),
    asyncHandler(async (req: uploadRequest, res: Response, next: NextFunction) => {

      const result = uploadFileSchema.safeParse({ upload_file: req.file });

      if (!result.success) {
        if (result.error instanceof ZodError) {
          const errors = result.error.errors.map(issue => issue.message);
          return next(new ValidationError('Invalid form data', errors));
        }
      }

      try {
        if (!req.file) {
          return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "No file uploaded"))
        }
        const bufferBase64 = req.file.buffer.toString('base64');
        const base64Image = `data:${req.file.mimetype};base64,${bufferBase64}`;

        const uploaded_url = await uploadService.uploadImage(base64Image)

        if (!uploaded_url) {
          return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, 'Failed to upload the image'));
        }
        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(STATUS_CODES.CREATED, { uploaded_url }, "Successfully uploaded the image."))
      } catch (error) {
        next(error)
      }
    }))


  app.post("/verify-user/",
    validateRequestBody(otpAndmsEmailSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const { otp, ms_email } = req.body


        const data = await userService.verifyUserEmail(ms_email, otp)
        return res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(
            STATUS_CODES.OK,
            data,
            "Account has been verified"
          ))
      } catch (error) {
        next(error)
      }
    }))


  app.post("/resend-otp",
    validateRequestBody(msEmailSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const { ms_email } = req.body


        const data = await userService.sendOtp(ms_email)

        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(
            STATUS_CODES.CREATED,
            {},
            "Otp has been sent successfully please check your Mail"
          ))
      } catch (error) {
        next(error)
      }
    }))

  app.post("/forgot-pass",
    validateRequestBody(msEmailSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const { ms_email } = req.body


        const data = await userService.sendOtp(ms_email)

        return res
          .status(STATUS_CODES.CREATED)
          .json(new ApiResponse(
            STATUS_CODES.CREATED,
            {},
            "Otp has been sent successfully please check your Mail"
          ))
      } catch (error) {
        next(error)
      }
    }))

  app.post("/verify-otp",
    validateRequestBody(otpAndmsEmailSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const { ms_email, otp } = req.body


        const isValid = await userService.verifyUserOtp(ms_email, otp)

        return res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(
            STATUS_CODES.OK,
            {},
            "OTP has been verified."
          ))
      } catch (error) {
        next(error)
      }
    }))
  app.put("/reset-pass",
    validateRequestBody(resetPasswordSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {

      try {

        const { ms_email, new_password } = req.body


        const result = await userService.resetPassword(ms_email, new_password)

        return res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(
            STATUS_CODES.OK,
            {},
            "Your password has been reset successfully."
          ))
      } catch (error) {
        next(error)
      }
    }))


  app.get(
    "/by-name",
    verifyJWT,
    asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const full_name = req.query.full_name
      const user_id = req.user_id
      try {
        const result = await userService.getUsersByName(String(full_name))
        res
          .status(STATUS_CODES.OK)
          .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the users."))
      } catch (error) {
        next(error)
      }
    })
  )
}