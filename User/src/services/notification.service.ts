// All the business logic will be here

import { OtpRepository } from "../database/repository/otp.repository.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import { generateOtpNumber } from "../utils/helper.js";
import logger from "../utils/logger.js";
import { sendMail } from "../utils/mailer.js";



class NotificationService {
    public otpRepository: OtpRepository

    constructor() {
        this.otpRepository = new OtpRepository()
    }

    async sendOtpMail(ms_email: string, user_id: string) {
        let result;
        try {

            const otpNumber = generateOtpNumber()
            const existingOtp = await this.otpRepository.findUser(user_id)

            if (existingOtp) {
                result = await this.otpRepository.updateUserOtp(otpNumber, String(existingOtp._id))
            } else {
                result = await this.otpRepository.createUserOtp(otpNumber, user_id)
            }

            if (result) {
                const message = `<p> Hi, </br> <span> your otp </span> <h3> ${result?.otp} </h3>  </p>`
                await sendMail({ userEmail: ms_email, subject: "testing mail", content: message })
            }
            return true
        } catch (error) {
            logger.error("email failure",{meta:error})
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
    NotificationService
}