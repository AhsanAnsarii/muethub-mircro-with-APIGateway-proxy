import { User } from "../models/index.js"
import type { InterfaceUser } from "../models/user.model.js"
import { APIError, BadRequestError, STATUS_CODES } from "../../utils/app_error.js"
import logger from "../../utils/logger.js"
// Deal with database operations

// enum userType {
//     STUDENT = "student",
//     TEACHER = "teacher"
// }
class UserRepository {

    async createUser(full_name: string, ms_email: string, password: string, user_type: string,role:string, department_id: string): Promise<InterfaceUser> {
        try {
            const user = new User({
                full_name,
                ms_email,
                password,
                status: false,
                department_id,
                user_type,
                role
            })
            const userResult = await user.save()
            return userResult
        } catch (error) {
            logger.error("create user",{meta:error})
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to create user"
            )

        }
    }

    async findUser(ms_email: string): Promise<InterfaceUser | null> {
        try {
            const existingUser = await User.findOne({ ms_email })
            return existingUser
        } catch (error) {

            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find user"
            )
        }
    }
    async findUserById(user_id: string): Promise<InterfaceUser | null> {
        try {
            const existingUser = await User.findById(user_id).populate("department_id","chat_group_id dept_name muet_group_id").select("-password -refresh_token")
            return existingUser
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find user"
            )
        }
    }

    async findVerifiedUsersByName(full_name: string): Promise<InterfaceUser[]> {
        try {
            // Using case-insensitive search
            const users = await User.find({
                full_name: { $regex: new RegExp(full_name, "i") },
                is_verified: true
            }).select("-password -refresh_token")

            return users
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find verified users by name"
            )
        }
    }
    
    async updateProfile(user_id: string, profile_url: string, full_name: string, about: string,): Promise<InterfaceUser | null> {

        try {
            const updatedUser = await User.findByIdAndUpdate(user_id,

                {
                    $set: {
                        profile_url,
                        full_name,
                        about
                    }
                },
                {
                    new: true,
                    upsert: true
                }
            )
            return updatedUser
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update the user profile"
            )
        }
    }
    async updatePassword(user_id: string,new_password:string): Promise<InterfaceUser | null> {

        try {
           const user = await User.findById(user_id)
           if(user){
            user.password= new_password
            await user.save({validateBeforeSave:false})
           }
           return user        
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update the user password"
            )
        }
    }
    async verifyUser(user_id: string): Promise<InterfaceUser | null> {
        try {
            return await User.findByIdAndUpdate(
                user_id,
                {
                    $set: {
                        is_verified: true
                    }
                },
                {
                    new: true,
                    upsert: true
                }
            )
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to verify the user profile"
            )
        }
    }
    async loginUser(user_id: string, refresh_token: string): Promise<InterfaceUser | null> {
        try {
            return await User.findByIdAndUpdate(
                user_id,
                {
                    $set: {
                        status: true,
                        refresh_token
                    }
                },
                {
                    new: true,
                    upsert: true
                }
            ).populate("department_id","chat_group_id dept_name").select("-password -refresh_token")
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to verify the user profile"
            )
        }
    }
    async logoutUser(user_id:string):Promise<InterfaceUser | null>{
        try {
            return await User.findByIdAndUpdate(user_id,{
                $set:{
                    status:false,
                    refresh_token:""
                },
            },
            {
                new:true
            }
        )
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to logout the user"
            )
        }
    }
    async updateCommunityLeaderStatus(userId: string, isLeader: boolean): Promise<InterfaceUser | null> {
    try {
        return await User.findByIdAndUpdate(
            userId,
            { $set: { is_community_leader: isLeader } },
            { new: true }
        );
    } catch (error) {
        throw new APIError(
            "API Error",
            STATUS_CODES.INTERNAL_ERROR,
            "Failed to update community leader status for user."
        );
    }
}


}
export {
    UserRepository
}