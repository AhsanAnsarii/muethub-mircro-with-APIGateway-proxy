import mongoose, { Types } from "mongoose"
import { Answer, InterfaceAnswer } from "../models/answer.model.js";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";
interface answerInputs {
    question_id: Types.ObjectId;
    body: string;
    user_id: Types.ObjectId;
    nested_reply_to?: Types.ObjectId; // reply_id of another answer
}

class answerRepository {

    async createAnswer(inputs: answerInputs): Promise<InterfaceAnswer | null> {
        try {
            let answer = await Answer.create(inputs);
            answer = await answer.populate("user_id", "_id full_name ms_email profile_url")

            return answer;

        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create answer.")
        }
    }

    async getUserAnswers(user_id: string): Promise<InterfaceAnswer[] | []> {
        try {
            return await Answer.find({
                user_id: new Types.ObjectId(user_id)
            }) .populate("user_id","_id full_name ms_email profile_url")
            .populate("nested_reply_to","_id question_id body user_id ").sort({ created_at: 1 })
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get user answers.")
        }
    }

    async getAnswerById(answer_id: string): Promise<InterfaceAnswer | null> {
        try {
            return await Answer.findById(answer_id).populate("user_id", "_id full_name ms_email profile_url")
                .populate("nested_reply_to", "_id question_id body user_id ")
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get answer.")
        }
    }

    async updateAnswer(answer_id: string, body: string): Promise<InterfaceAnswer | null> {
        try {
            return await Answer.findByIdAndUpdate(answer_id, {
                $set: {
                    body
                }
            },
                {
                    new: true
                }
            ).populate("user_id", "_id full_name ms_email profile_url")
                .populate("nested_reply_to", "_id question_id body user_id ")
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update answer.")
        }
    }

    async deleteAnswer(answer_id: string): Promise<InterfaceAnswer | null> {
        try {
            return await Answer.findByIdAndDelete(answer_id)
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete answer.")
        }
    }
    async answerReact(answer_id: string, user_id: string) {
        try {
            const answer = await Answer.findById(answer_id)
                .populate("user_id", "_id full_name ms_email profile_url")
                .populate("nested_reply_to", "_id question_id body user_id ")
            if (answer) {
                let liked_by = answer.liked_by
                if (liked_by.length > 0) {
                    let isExist = false
                    liked_by.map((id) => {
                        if (id.toString() === user_id.toString()) {
                            const index = liked_by.indexOf(id)
                            liked_by.splice(index, 1)
                            isExist = true
                        }
                    })
                    if (!isExist) {
                        liked_by.push(new mongoose.Types.ObjectId(user_id))
                    }
                } else {
                    liked_by.push(new mongoose.Types.ObjectId(user_id))
                }
                answer.liked_by = liked_by
            }
            const updatedAnswer = await answer?.save()
            return updatedAnswer
        } catch (error) {
            logger.error("error", { meta: error })
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to react answer.")
        }
    }



}

export {
    answerRepository
}