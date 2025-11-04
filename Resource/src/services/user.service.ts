// All the business logic will be here

import { UserRepository } from "../database/index.js"
import { User } from "../database/models/user.model.js"
import { OtpRepository } from "../database/repository/otp.repository.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js"
import { getBatchCodeAndDept, getUserType, validateOneMinuteExpiry, validateThreeMinuteExpiry } from "../utils/helper.js"
import logger from "../utils/logger.js"
import { BatchService } from "./batch.service.js"
import { ChatService } from "./chat.service.js"
import { DepartmentService } from "./department.service.js"
import { NotificationService } from "./notification.service.js"

interface userSignUpInput {
    ms_email: string,
    full_name: string,
    password: string,
    dept_name?: string
}
interface userLoginInput {
    ms_email: string,
    password: string
}
interface updateUserInput {
    user_id: string,
    full_name: string,
    about: string,
    profile_url: string
}

class UserService {
    public repository: UserRepository
    public otpRepository: OtpRepository
    public departmentService: DepartmentService
    public batchService: BatchService
    public notificationService: NotificationService
    public chatService: ChatService

    constructor() {
        this.repository = new UserRepository()
        this.otpRepository = new OtpRepository()
        this.departmentService = new DepartmentService()
        this.batchService = new BatchService()
        this.notificationService = new NotificationService()
        this.chatService = new ChatService()
    }

    async signUp(userInputs: userSignUpInput) {
        const { ms_email, full_name, password, dept_name } = userInputs;

        let department_id = "";
        let chat_id = "";
        let muet_chat_id = "";
        let user_type: string;
        let batch_id = "";
        let role = "user";

        try {
            // Check if user already exists
            const existingUser = await this.repository.findUser(ms_email);
            if (existingUser) {
                if (!existingUser.is_verified) {
                    throw new APIError(
                        "API Error",
                        STATUS_CODES.UN_AUTHORISED,
                        "User is already registered, please verify your email"
                    );
                }
                throw new APIError(
                    "API Error",
                    STATUS_CODES.CONFLICT_OCCURED,
                    "Account already registered, please login"
                );
            }

            // Determine user type
            user_type = getUserType(ms_email);
            if (user_type === "unknown") {
                throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "Invalid email");
            }

            if (user_type === "student") {
                const parsedData = getBatchCodeAndDept(ms_email);
                if (!parsedData) {
                    throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Invalid MS email");
                }

                const { batchCode, deptCode } = parsedData;

                // Run batch & department fetch in parallel
                const [batch, department] = await Promise.all([
                    this.batchService.getBatch(batchCode),
                    this.departmentService.getDept(deptCode),
                ]);

                if (!batch) throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "Batch not found");
                if (!department) throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "Department not found");

                batch_id = String(batch._id);
                department_id = String(department._id);
                chat_id = String(department.chat_group_id);
                muet_chat_id = String(department.muet_group_id);
            }

            if (user_type === "teacher" && dept_name) {
                const department = await this.departmentService.getDept(dept_name);
                if (!department) {
                    throw new APIError("API Error", STATUS_CODES.BAD_REQUEST, "Department not found");
                }

                department_id = String(department._id);
                chat_id = String(department.chat_group_id);
                muet_chat_id = String(department.muet_group_id);
                role = "admin";
            }

            // Create user
            const user = await this.repository.createUser(
                full_name,
                ms_email,
                password,
                user_type,
                role,
                department_id
            );

            if (!user) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create user");
            }

            // Post-creation steps: add user to batch/department & chats
            const userId = String(user._id);

            if (user_type === "teacher" && chat_id) {

                await Promise.all([
                    this.departmentService.addTeacherInDepartment(department_id, userId),
                    this.chatService.joinGroupChat(chat_id, userId,true),
                    this.chatService.joinGroupChat(muet_chat_id, userId,true),
                  ]);

            } else if (user_type === "student" && chat_id) {

                await Promise.all([
                    this.batchService.addStudentInBatch(batch_id, userId),
                    this.chatService.joinGroupChat(chat_id, userId),
                    this.chatService.joinGroupChat(muet_chat_id, userId)]);
                    
            }

            // Add OTP mail in parallel
            await this.notificationService.sendOtpMail(ms_email, userId);

            // Return freshly created user
            return this.repository.findUserById(userId);

        } catch (error) {
            if (error instanceof APIError) throw error;
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
        }
    }

    async getCurrentUser(user_id: string) {
        try {
            return await this.repository.findUserById(user_id)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async logoutUser(user_id: string) {
        try {
            const isLogout = await this.repository.logoutUser(user_id)
            if (!isLogout) {
                throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Invalid token.")
            }
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async updateProfile(userInputs: updateUserInput) {

        const { user_id, full_name, about, profile_url } = userInputs
        try {
            return await this.repository.updateProfile(user_id, profile_url, full_name, about)
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async loginUser(userInputs: userLoginInput) {
        const { ms_email, password } = userInputs
        try {
            const user = await this.repository.findUser(ms_email)
            if (!user) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Please register the email")
            }

            if (!user.is_verified) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Please verify your email")
            }

            const isCorrect = await user.validatePassword(password)

            if (!isCorrect) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Invalid user credentials")
            }

            const access_token = user.generateAccessToken()
            const refresh_token = user.generateRefreshToken()

            const result = await this.repository.loginUser(String(user._id), refresh_token)

            return { access_token, refresh_token, user: result }

        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async verifyUserEmail(ms_email: string, otp: number) {
        try {
            const user = await this.repository.findUser(ms_email)
            if (user?.is_verified) {
                throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Email is already verified.")
            }
            const userOtp = await this.otpRepository.findUserwithOtp(String(user?._id), otp)
            if (!userOtp) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Invalid otp.")
            }
            const isExpire = validateThreeMinuteExpiry(Number(userOtp.timestamps))
            if (isExpire) {
                throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Otp has been expired.")
            }

            const result = await this.repository.verifyUser(String(user?._id))
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async sendOtp(ms_email: string) {

        try {
            const user = await this.repository.findUser(ms_email)
            if (!user) {
                throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Email doesn't exist.")
            }

            const oldOtp = await this.otpRepository.findUser(String(user._id))

            if (oldOtp) {
                const isExpire = validateOneMinuteExpiry(Number(oldOtp.timestamps))
                if (!isExpire) {
                    throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "please try 1 minute later.")
                }
            }

            const isSent = await this.notificationService.sendOtpMail(user.ms_email, String(user._id))
            return isSent

        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async verifyUserOtp(ms_email: string, otp: number) {
        try {
            const user = await this.repository.findUser(ms_email)

            const userOtp = await this.otpRepository.findUserwithOtp(String(user?._id), otp)

            if (!userOtp) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Invalid otp.")
            }

            const isExpire = validateThreeMinuteExpiry(Number(userOtp.timestamps))
            if (isExpire) {
                throw new APIError("API Error", STATUS_CODES.INVALID_REQUEST, "Otp has been expired.")
            }

            return isExpire
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async resetPassword(ms_email: string, new_password: string) {
        try {
            const user = await this.repository.findUser(ms_email)

            const updatedUser = await this.repository.updatePassword(String(user?._id), new_password)

            if (!updatedUser) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Sorry we couldn't update the password.")
            }

            return updatedUser
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async setCommunityLeaderStatus(user_id: string, isLeader: boolean) {
        try {
            const updatedUser = await this.repository.updateCommunityLeaderStatus(user_id, isLeader)

            return updatedUser
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getUsersByName(full_name: string) {
        try {
            const users = await this.repository.findVerifiedUsersByName(full_name)

            return users
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

}
export {
    UserService
}