import jwt, { JwtPayload } from "jsonwebtoken"
import { Request, Response, NextFunction } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError, BadRequestError, STATUS_CODES } from "../../utils/app_error.js";
import { ACCESS_TOKEN_SECRET } from "./../../config/index.js"
import { UserService } from "../../services/user.service.js";
import { InterfaceUser } from "../../database/models/user.model.js";
import logger from "../../utils/logger.js";

const userService = new UserService()
export interface AuthenticatedRequest extends Request {
    user_id?: string;
    access_token?:string;
    user?:InterfaceUser
}

const verifyJWT = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {

        const token = req?.cookies?.access_token || req.get('Authorization')?.replace("Bearer ", "")

        if (!token) {
            return next(new APIError("Bad Request", STATUS_CODES.UN_AUTHORISED, "Unauthorized request"))
        }

        const decodedToken = jwt.verify(token, ACCESS_TOKEN_SECRET as string) as JwtPayload

        if (!decodedToken) {
            return next(new APIError("Invalid request", STATUS_CODES.INVALID_REQUEST, "Access Token expired or used"))
        }
        const user = await userService.getCurrentUser(decodedToken._id)
        if (!user) {
            return next(new APIError("Forbidden", STATUS_CODES.UN_AUTHORISED, "Unauthorized request"))
        }
       
        req.user_id = user._id as string
        req.user = user
        req.access_token=token
        next()

    } catch (error) {

        if (error instanceof Error) {
            return next(new APIError("Invalid request", STATUS_CODES.INVALID_REQUEST, error.message || "Invalid Access Token"))
        }
    }

})

export const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userRole = req.user?.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return next(
        new APIError(
          "Forbidden",
          STATUS_CODES.UN_AUTHORISED,
          "You are not authorized to access this resource"
        )
      );
    }

    next();
  };
};
export const verifyCommunityLeader = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const is_community_leader = req.user?.is_community_leader;

    if (!is_community_leader) {
      return next(
        new APIError(
          "Forbidden",
          STATUS_CODES.UN_AUTHORISED,
          "You are not authorized to access this service."
        )
      );
    }

    next();
  };

const verifyLogout = (req: Request, res: Response, next: NextFunction) => {


    const accessToken = req?.cookies?.accessToken || req.get("Authorization")?.replace("Bearer ", "")
    const refreshToken = req?.cookies?.refreshToken

    if (accessToken || refreshToken) {
        return next(new BadRequestError("Access denied"))
    }

    next()


}

export {
    verifyJWT,
    verifyLogout
}