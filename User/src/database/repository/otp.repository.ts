
import { APIError, STATUS_CODES } from "../../utils/app_error.js"
import { Otp } from "../models/index.js"

class OtpRepository {

    async createUserOtp(otp: number, user_id: string) {
        try {
            const currentDate = new Date()
            return await Otp.create({
                user_id,
                otp,
                timestamps: new Date(currentDate)
            })

        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create user otp.")
        }
    }

    async updateUserOtp(otp: number, otp_id: string) {
        try {
            const currentDate = new Date()
            return await Otp.findByIdAndUpdate(
                otp_id,
                {
                    $set: {
                        otp,
                        timestamps: new Date(currentDate)
                    }
                },
                {
                    new: true,
                    upsert: true,
                    setDefaultsOnInsert: true
                }
            )
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update user otp.")
        }
    }
    async findUserwithOtp(user_id: string, otp: number) {
        try {
            return await Otp.findOne({
                $and: [{ user_id }, { otp }]
            })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find user otp.")
        }
    }
    async findUser(user_id: string) {
        try {
            return await Otp.findOne({ user_id })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to find user otp.")
        }
    }

}
export {
    OtpRepository
}