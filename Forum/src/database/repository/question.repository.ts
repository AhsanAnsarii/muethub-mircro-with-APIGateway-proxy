import mongoose, { Types } from "mongoose"
import { InterfaceQuestion, Question } from "../models/question.model.js";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";

interface questionInputs {
    body: string;
    auther_name: string;
    tags: string[];
}
// Deal with database operations
class questionRepository {


    async createQuestion(inputs: questionInputs): Promise<InterfaceQuestion | null> {
        try {
            return await Question.create(inputs)

        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create question.")
        }
    }

    async getQuestions(
        page = 1,
        limit = 10,
        tags: string[] = []
    ): Promise<{
        questions: InterfaceQuestion[];
        totalItems: number;
        totalPages: number;
        currentPage: number;
    }> {
        try {
            const skip = (page - 1) * limit;

            const query: Record<string, any> = {
                // is_approved: "approved"
            };

            if (tags.length > 0) {
                query.tags = { $in: tags };
            }

            const [questions, totalItems] = await Promise.all([
                Question.find(query)
                    .sort({ created_at: -1 })
                    .skip(skip)
                    .limit(limit)
                    .select("-__v"),
                Question.countDocuments(query)
            ]);

            const totalPages = Math.ceil(totalItems / limit);

            return {
                questions,
                totalItems,
                totalPages,
                currentPage: page
            };
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get questions."
            );
        }
    }


    async getQuestionById(question_id: string): Promise<InterfaceQuestion | null> {
        try {
            return await Question.findOne({
                $and: [
                    { _id: new Types.ObjectId(question_id) },
                    { is_approved: "approved" }
                ]
            })
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get question."
            );
        }
    }

    async getQuestionDetails(
        question_id: string,
        limit = 10,
        cursor?: Date
    ): Promise<InterfaceQuestion | null> {

        try {
            const matchReplyStage: any[] = [
                {
                    $match: {
                        $expr: {
                            $in: ["$_id", "$$answer_ids"]
                        }
                    }
                },
                { $sort: { created_at: 1 } }
            ];

            if (cursor) {
                matchReplyStage.push({
                    $match: {
                        created_at: { $gt: cursor }
                    }
                });
            }

            matchReplyStage.push({ $limit: limit + 1 });

            matchReplyStage.push(
                {
                    $lookup: {
                        from: "usercaches",
                        localField: "user_id",
                        foreignField: "_id",
                        as: "user_id"
                    }
                },
                {
                    $unwind: {
                        path: "$user_id",
                        preserveNullAndEmptyArrays: true
                    }
                },
                {
                    $lookup: {
                        from: "answers",
                        localField: "nested_reply_to",
                        foreignField: "_id",
                        as: "nested_reply_to"
                    }
                },
                {
                    $unwind: {
                        path: "$nested_reply_to",
                        preserveNullAndEmptyArrays: true
                    }
                },
                {
                    $project: {
                        question_id: 1,
                        body: 1,
                        created_at: 1,
                        liked_by: 1,
                        user_id: {
                            _id: "$user_id._id",
                            full_name: "$user_id.full_name",
                            ms_email: "$user_id.ms_email",
                            profile_url: "$user_id.profile_url"
                        },
                        nested_reply_to: {
                            $cond: {
                                if: { $gt: ["$nested_reply_to._id", null] },
                                then: {
                                    _id: "$nested_reply_to._id",
                                    question_id: "$nested_reply_to.question_id",
                                    body: "$nested_reply_to.body",
                                    user_id: "$nested_reply_to.user_id"
                                },
                                else: null
                            }
                        }
                    }
                }



            );

            const result = await Question.aggregate([
                {
                    $match: { _id: new Types.ObjectId(question_id) }
                },
                {
                    $lookup: {
                        from: "answers",
                        let: { answer_ids: "$answers" },
                        pipeline: matchReplyStage,
                        as: "replies"
                    }
                },
                {
                    $project: {
                        is_approved: 0,
                        tags: 0,
                        __v: 0,
                        answers: 0
                    }
                }
            ]);

            if (!result[0]) return null;

            const question = result[0];
            const replies = question.replies || [];

            const hasMore = replies.length > limit;
            if (hasMore) replies.pop(); // remove extra one

            const nextCursor = hasMore ? replies[replies.length - 1].created_at : null;

            return {
                ...question,
                replies,
                nextCursor,
                hasMore
            };
        } catch (error) {
            logger.error("question detail error", { meta: error });
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get question."
            );
        }
    }


    async addAnswerToQuestion(question_id: Types.ObjectId, answer_id: string): Promise<InterfaceQuestion | null> {
        try {
            return await Question.findByIdAndUpdate(question_id,
                {
                    $addToSet: {
                        answers: new Types.ObjectId(answer_id)
                    }
                },
            )
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get question."
            );
        }
    }
    async removeAnswerFromQuestion(question_id: Types.ObjectId, answer_id: string): Promise<InterfaceQuestion | null> {
        try {
            return await Question.findByIdAndUpdate(question_id,
                {
                    $pull: {
                        answers: new Types.ObjectId(answer_id)
                    }
                },
            )
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get question."
            );
        }
    }
    async updateQuestionStatus(question_id: string, status: "approved" | "rejected"): Promise<InterfaceQuestion | null> {
        try {
            return await Question.findByIdAndUpdate(question_id, {
                $set: {
                    is_approved: status
                }
            },
                {
                    new: true
                }
            )
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update the status of question."
            );
        }
    }

    async getPendingQuestions(): Promise<InterfaceQuestion[] | []> {
        try {
            return await Question.find({
                is_approved: "pending"
            }).sort({ created_at: 1 })
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to get pending questions."
            );
        }
    }
    async deleteQuestion(question_id: string): Promise<InterfaceQuestion | null> {
        try {
            return await Question.findByIdAndDelete(question_id)
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete question."
            );
        }
    }
    async questionReact(question_id: string, user_id: string): Promise<InterfaceQuestion | null> {
        try {
            const question = await Question.findById(question_id)
            if (question) {
                let liked_by = question.liked_by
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
                question.liked_by = liked_by
            }
            const updatedQuestion = await question?.save()
            return updatedQuestion as InterfaceQuestion
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to react question.")
        }
    }


}
export {
    questionRepository
}