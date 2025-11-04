import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { CommunityService } from "../services/community.service.js"
import { AuthenticatedRequest, authorizeRoles, verifyCommunityLeader, verifyJWT } from "./middleware/auth.middleware.js"
import { Types } from "mongoose"
import { APIError, STATUS_CODES, ValidationError } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { ZodError } from "zod"
import { addMemberSchema, communityIDSchema, createCommunitySchema, createEventSchema, createLeaderRequestSchema, eventIDSchema, leaderIDSchema, leaderRequestIDSchema, leaderStatusUserIDSchema, removeMemberSchema, updateCommunityApprovalSchema, updateCommunitySchema, updateCommunityStatusSchema, updateEventRegistrationLinkSchema, updateEventSchema, updateEventStatusSchema, updateJoinLinkSchema, updateLeaderStatusSchema, UpdateMemberParamSchema, UpdateMemberSchema, updateSocialLinksSchema, uploadFileSchema } from "./validationSchemas/index.js"
import { upload } from "../utils/cloudinaryUpload.js"
import { UploadService } from "../services/upload.service.js"
import { UserService } from "../services/user.service.js"
import { EventService } from "../services/event.service.js"
import { validateRequestBody, validateRequestParams } from "./middleware/validation.middleware.js"
import logger from "../utils/logger.js"


interface UploadRequest extends Request {
   file?: Express.Multer.File;
}


export const communityApi = (app: Express) => {

   const communityService = new CommunityService()
   const uploadService = new UploadService();
   const userService = new UserService();
   const eventService = new EventService();





   app.post(
      "/community/upload-image",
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

   app.post(
      "/community/upload-multi-image",
      verifyJWT,
      authorizeRoles("admin", "subadmin", "user"),
      upload.array("upload_file", 10), // allow up to 10 files
      asyncHandler(async (req: UploadRequest, res: Response, next: NextFunction) => {
         try {
            if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
               return next(new APIError("API Error", STATUS_CODES.NOT_FOUND, "No files uploaded"));
            }

            const files = req.files as Express.Multer.File[];

            // Validate each file using your zod schema
            for (const file of files) {
               const result = uploadFileSchema.safeParse({ upload_file: file });
               if (!result.success) {
                  if (result.error instanceof ZodError) {
                     const errors = result.error.errors.map((issue) => issue.message);
                     return next(new ValidationError("Invalid form data", errors));
                  }
               }
            }

            // Upload each file to Cloudinary
            const uploadPromises = files.map(async (file) => {
               const bufferBase64 = file.buffer.toString("base64");
               const base64Image = `data:${file.mimetype};base64,${bufferBase64}`;
               return await uploadService.uploadImage(base64Image);
            });

            const uploaded_urls = await Promise.all(uploadPromises);

            // If any upload failed, filter it out
            const successfulUploads = uploaded_urls.filter((url) => url !== null);

            if (successfulUploads.length === 0) {
               return next(new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Failed to upload images"));
            }

            return res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(STATUS_CODES.CREATED, { uploaded_urls: successfulUploads }, "Successfully uploaded images."));
         } catch (error) {
            next(error);
         }
      })
   );


   //  User route - submit leader request
   app.post(
      "/community/request-leader",
      verifyJWT,
      validateRequestBody(createLeaderRequestSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { personal_gmail, student_id, description, contact_no, year, credential_certificate } = req.body
         const leader = req.user_id
         try {
            const result = await communityService.createLeaderRequest({
               leader: new Types.ObjectId(leader),
               personal_gmail,
               student_id,
               description,
               contact_no,
               year,
               credential_certificate
            })
            res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(STATUS_CODES.CREATED, result, "Request has been submitted."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  Admin route - get request by ID
   app.get(
      "/community/admin/request/:request_id",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(leaderRequestIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { request_id } = req.params
         try {
            const result = await communityService.getLeaderRequestById(request_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the request."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  Admin route - get all leader requests
   app.get(
      "/community/admin/requests",
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         try {
            const result = await communityService.getAllLeaderRequests()
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched all leader requests."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Admin route - get requests by specific leader
   app.get(
      "/community/admin/requests/leader/:leader_id",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(leaderIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { leader_id } = req.params
         try {
            const result = await communityService.getRequestsByLeader(leader_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched leader's requests."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  Admin route - delete leader request
   app.delete(
      "/community/admin/request/:request_id",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(leaderRequestIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { request_id } = req.params
         try {
            const result = await communityService.deleteLeaderRequest(request_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community leader request deleted successfully."))
         } catch (error) {
            next(error)
         }
      })
   )
   //  Admin route - set community leader status
   app.post(
      "/community/admin/leader-status/:user_id",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(leaderStatusUserIDSchema),
      validateRequestBody(updateLeaderStatusSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { isLeader } = req.body
         const { user_id } = req.params
         try {
            const result = await userService.setCommunityLeaderStatus(user_id, isLeader)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community leader status updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   // ================= Community APIs =================


   //  Create community only for community leader
   app.post(
      "/community/create",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestBody(createCommunitySchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         try {
            const result = await communityService.createCommunity(req.body)
            res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(STATUS_CODES.CREATED, result, "Community created successfully."))
         } catch (error) {
            next(error)
         }
      })
   )
   //Get all communities (public)
   app.get(
      "/community/get-all",
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const page = Number(req.query.page) || 1;
         const limit = Number(req.query.limit) || 10;
         const community_name = String(req.query.community_name)
         logger.info("community_name", { meta: community_name })
         try {
            const result = await communityService.getAllCommunities(page, limit, community_name)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched all communities."))
         } catch (error) {
            next(error)
         }
      })
   )
   // get community by id with events
   app.get(
      "/community/with-events/:community_id",
      validateRequestParams(communityIDSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { community_id } = req.params;
         try {
            const community = await communityService.getCommunityById(community_id)
            const events = await eventService.getEventsByCommunity(community_id);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK,{community,events}, "Community events fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   //Get all pending communities (admin)
   app.get(
      "/community/admin/get-all/pending",
      verifyJWT,
      authorizeRoles("admin"),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const result = await communityService.getAllPendingCommunities()
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched all pending communities."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  Get community by ID only for community leader
   app.get(
      "/community/:community_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         try {
            const result = await communityService.getCommunityById(community_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched community details."))
         } catch (error) {
            next(error)
         }
      })
   )


   // Update community only for community leader
   app.put(
      "/community/:community_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      validateRequestBody(updateCommunitySchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }

            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.updateCommunity(community_id, req.body)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Delete community 
   app.delete(
      "/community/:community_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.deleteCommunity(community_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community deleted successfully."))
         } catch (error) {
            next(error)
         }
      })
   )


   // Approve/reject community (admin)
   app.put(
      "/community/admin/:community_id/approval",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(communityIDSchema),
      validateRequestBody(updateCommunityApprovalSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const { is_approved } = req.body // pending | approved | rejected
         try {
            const result = await communityService.updateApprovalStatus(community_id, is_approved)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community approval status updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Update community status only for community leader
   app.put(
      "/community/:community_id/status",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      validateRequestBody(updateCommunityStatusSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const { status } = req.body // active | inactive | deleted
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.updateStatus(community_id, status)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community status updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  fetch registered users by their name only for community leader
   app.get(
      "/community/users/by-name",
      verifyJWT,
      verifyCommunityLeader,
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
   //  fetch communities by president user only for community leader
   app.get(
      "/community/user/communities",
      verifyJWT,
      verifyCommunityLeader,
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const user_id = req.user_id
         try {
            const result = await communityService.getAllCommunitiesByPresidentUser(String(user_id))
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Successfully fetched the communities by user."))
         } catch (error) {
            next(error)
         }
      })
   )
   //  get members only for community leader
   app.get(
      "/community/:community_id/members",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.getMember(community_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK,{members:result?.other_members}, "Members fetched successfully."))
         } catch (error) {
            next(error)
         }
      })
   )
   //  Add member only for community leader
   app.post(
      "/community/:community_id/member",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      validateRequestBody(addMemberSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const { user, position, profile } = req.body
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.addMember(community_id, { user: new Types.ObjectId(user), position, profile })
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, {members:result?.other_members}, "Member added successfully."))
         } catch (error) {
            next(error)
         }
      })
   )
   //  Edit member only for community leader
   app.put(
      "/community/:community_id/member/:member_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(UpdateMemberParamSchema),
      validateRequestBody(UpdateMemberSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id,member_id} = req.params
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.updateMember(community_id,member_id,req.body)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK,{member:result?.other_members}, "Member updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   //  Remove member only for community leadaer
   app.delete(
      "/community/:community_id/member/:user_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(removeMemberSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id, user_id } = req.params
         const leader_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== leader_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.removeMember(community_id, user_id)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Member removed successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Update social links only for community leader
   app.put(
      "/community/:community_id/social-links",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      validateRequestBody(updateSocialLinksSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const { social_links } = req.body
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.updateSocialLinks(community_id, social_links)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Social links updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   // Update join community link only for community leader
   app.put(
      "/community/:community_id/join-link",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(communityIDSchema),
      validateRequestBody(updateJoinLinkSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { community_id } = req.params
         const { link } = req.body
         const user_id = req.user_id
         try {

            const community = await communityService.findCommunityById(community_id)
            if (!community) {
               return next(new APIError("NOT FOUND", STATUS_CODES.NOT_FOUND, "Community doesn't exist."))
            }
            if (community.president.user.toString() !== user_id?.toString()) {
               return next(new APIError("UN_AUTHORISED", STATUS_CODES.UN_AUTHORISED, "You are not authorised for this service."))
            }
            const result = await communityService.updateJoinCommunity(community_id, link)
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Join community link updated successfully."))
         } catch (error) {
            next(error)
         }
      })
   )

   /**
    * =============================
    *  User Accessible Routes
    * =============================
    */
   app.get(
      "/community/events/get-all",
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const result = await eventService.getAllEvents();
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "All events fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.get(
      "/community/events/by-id/:event_id",
      validateRequestParams(eventIDSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { event_id } = req.params;
         try {
            const result = await eventService.getEventById(event_id);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Event fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.get(
      "/community/events/byCommunityId/:community_id",
      validateRequestParams(communityIDSchema),
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         const { community_id } = req.params;
         try {
            const result = await eventService.getEventsByCommunity(community_id);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Community events fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.get(
      "/community/events/upcoming",
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const result = await eventService.getUpcomingEvents();
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Upcoming events fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.get(
      "/community/events/past",
      asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
         try {
            const result = await eventService.getPastEvents();
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Past events fetched successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   /**
    * =============================
    *  Admin Routes only for community leader.
    * =============================
    */
   app.post(
      "/community/admin/events",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestBody(createEventSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const {
            event_name,
            mode,
            is_paid,
            description,
            start_date,
            end_date,
            poster,
            status,
            registeration_link,
            community_id,
         } = req.body;

         try {
            const result = await eventService.createEvent({
               event_name,
               mode,
               is_paid,
               description,
               start_date,
               end_date,
               poster,
               status,
               registeration_link,
               community_id: new Types.ObjectId(community_id),
            });

            res
               .status(STATUS_CODES.CREATED)
               .json(new ApiResponse(STATUS_CODES.CREATED, result, "Event created successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.put(
      "/community/admin/events/:event_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(eventIDSchema),
      validateRequestBody(updateEventSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { event_id } = req.params;
         try {
            const result = await eventService.updateEvent(event_id, req.body);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Event updated successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.delete(
      "/community/admin/events/:event_id",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(eventIDSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { event_id } = req.params;
         try {
            const result = await eventService.deleteEvent(event_id);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Event deleted successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.patch(
      "/community/admin/events/:event_id/status",
      verifyJWT,
      verifyCommunityLeader,
      validateRequestParams(eventIDSchema),
      validateRequestBody(updateEventStatusSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { event_id } = req.params;
         const { status } = req.body;
         try {
            const result = await eventService.updateEventStatus(event_id, status);
            res
               .status(STATUS_CODES.OK)
               .json(new ApiResponse(STATUS_CODES.OK, result, "Event status updated successfully."));
         } catch (error) {
            next(error);
         }
      })
   );

   app.patch(
      "/community/admin/events/:event_id/registration-link",
      verifyJWT,
      authorizeRoles("admin"),
      validateRequestParams(eventIDSchema),
      validateRequestBody(updateEventRegistrationLinkSchema),
      asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
         const { event_id } = req.params;
         const { registeration_link } = req.body;
         try {
            const result = await eventService.updateRegistrationLink(event_id, registeration_link);
            res
               .status(STATUS_CODES.OK)
               .json(
                  new ApiResponse(STATUS_CODES.OK, result, "Event registration link updated successfully.")
               );
         } catch (error) {
            next(error);
         }
      })
   );


}
