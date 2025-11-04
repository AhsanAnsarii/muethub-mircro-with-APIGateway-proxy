// All the business logic will be here

import { questionRepository, answerRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js"
import { Types } from "mongoose"
import logger from "../utils/logger.js"
import { DataSetRepository } from "../database/repository/dataSet.repository.js"
import { deleteVector, embedText, upsertVector } from "../chatbot/vector-store.js"
import { UserCacheRepository } from "../database/repository/user_cache.repository.js"


class ForumService {
    public questionRepository: questionRepository
    public answerRepository: answerRepository
    public dataSetRepository: DataSetRepository;
    public userCacheRepository:UserCacheRepository
    constructor() {
        this.questionRepository = new questionRepository()
        this.answerRepository = new answerRepository()
        this.dataSetRepository= new DataSetRepository()
        this.userCacheRepository=new UserCacheRepository()
    }

    async uploadQuestion(body: string, auther_name: string, tags: string[],) {
        try {
            const question = await this.questionRepository.createQuestion({ body, auther_name, tags })
            return question
        } catch (error) {
            this.handleError(error, "Unable to upload question.");
        }
    }

    async getAllApprovedQuestions(page: number, limit: number, tags?: string[]) {
        try {
            const result = await this.questionRepository.getQuestions(page, limit, tags)
            return result
        } catch (error) {
            this.handleError(error, "Unable to get all approved questions.");
        }
    }
    async getQuestionDetails(question_id: string, limit: number, cursor?: Date) {
        try {
            const questionDetails = this.questionRepository.getQuestionDetails(question_id, limit, cursor)
            return questionDetails
        } catch (error) {
             this.handleError(error, "Unable to get question details.");
        }
    }
    async manageQuestionStatus(question_id: string, status: "approved" | "rejected") {
        try {
            const question = await this.questionRepository.updateQuestionStatus(question_id, status)
            return question
        } catch (error) {
            this.handleError(error, "Unable to approve or reject question.");
        }
    }
    async getAllPendingQuestions() {
        try {
            const questions = await this.questionRepository.getPendingQuestions()
            return questions
        } catch (error) {
            this.handleError(error, "Unable to get all pending question.");
        }
    }
    async deleteQuestion(question_id: string) {
        try {
            return await this.questionRepository.deleteQuestion(question_id)
        } catch (error) {
            this.handleError(error, "Unable to delete question.");
        }
    }

    async submitAnswer(question_id: Types.ObjectId, body: string, user_id: Types.ObjectId, nested_reply_to?: Types.ObjectId) {
        try {
            const question = await this.questionRepository.getQuestionById(String(question_id))
            if (!question) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Question not found or not approved.")
            }
            const answer = await this.answerRepository.createAnswer({ question_id, body, user_id, nested_reply_to })
            await this.questionRepository.addAnswerToQuestion(question_id, String(answer?._id))
            return answer
        } catch (error) {
            this.handleError(error, "Unable to submit answer");
        }
    }
    async getUserAnswers(user_id: string) {
        try {
            const questions = await this.answerRepository.getUserAnswers(user_id)
            return questions
        } catch (error) {
            this.handleError(error, "Unable to get user answers");
        }
    }
    async updateAnswer(answer_id: string, body: string) {
        try {
            const answer = await this.answerRepository.updateAnswer(answer_id, body)
            return answer
        } catch (error) {
            this.handleError(error, "Unable to update answer");
        }
    }
    async deleteAnswer(answer_id: string, user_id: string) {
        try {
            const isExit = await this.answerRepository.getAnswerById(answer_id)
            if (!isExit) {
                throw new APIError("API Error", STATUS_CODES.NOT_FOUND, "Answer not found")
            }
            if (isExit.user_id._id.toString() !== user_id.toString()) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "You are not authorized to delete this answer.")
            }
            const answer = await this.answerRepository.deleteAnswer(answer_id)
            await this.questionRepository.removeAnswerFromQuestion(isExit.question_id, String(isExit._id))
            return answer
        } catch (error) {
            this.handleError(error, "Unable to delete answer");
        }
    }
    async handleReactAnswer(answer_id: string, user_id: string) {
        try {
            return await this.answerRepository.answerReact(answer_id, user_id)
        } catch (error) {
            this.handleError(error, "Unable to react answer");
        }
    }
    async handleReactQuestion(question_id: string, user_id: string) {
        try {
            return await this.questionRepository.questionReact(question_id, user_id)
        } catch (error) {
             this.handleError(error, "Unable to react question");
        }
    }


    async addDataSet(content: string, vectorId: string) {
        try {
            const vector = await embedText(content)
            await upsertVector(vectorId, vector, content);
            return await this.dataSetRepository.create(content, vectorId);
        } catch (error) {
            this.handleError(error, "Unable to add data-set");
        }
    }

    async getAllDataSets(page: number = 1, limit: number = 10) {
        try {
            return await this.dataSetRepository.getAll(page, limit);
        } catch (error) {
            this.handleError(error, "Unable to get all data-sets");
        }
    }

    async getDataSetById(id: string) {
        try {
            const dataSet = await this.dataSetRepository.getById(id);
            if (!dataSet) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Data-set not found");
            }
            return dataSet;
        } catch (error) {
            this.handleError(error, "Unable to get data-set by ID");
        }
    }

    async updateDataSet(id: string, content: string) {
        try {
            const updated = await this.dataSetRepository.update(id, { content });
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Data-set not found or not updated");
            }
            const vector = await embedText(content);
            await upsertVector(updated?.vectorId, vector, content);
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update data-set");
        }
    }

    async deleteDataSet(id: string) {
        try {
            const deleted = await this.dataSetRepository.delete(id);
            await deleteVector(String(deleted?.vectorId));
            if (!deleted) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Data-set not found or already deleted");
            }
            return deleted;
        } catch (error) {
            this.handleError(error, "Unable to delete data-set");
        }
    }

     async SubscribeEvents(payload: any) {
            const { event, data } = payload
            logger.info("payload", { meta: payload })
            const {user_id,full_name,profile_url,ms_email} = data
            switch (event) {
                case "USER_CREATED":
                case "USER_UPDATED":
                    this.userCacheRepository.upsertUser(user_id, {
                        full_name, profile_url, ms_email
                    });
                    break;
                case "TEST":
                    console.log("TEST app event is working inside chat service.")
                    break;
                default:
                    break;
            }
        }

    private handleError(error: unknown, defaultMessage: string): never {
        if (error instanceof APIError) {
            logger.error("error",{meta:error.message})
            throw error;
        } else if (error instanceof Error) {
            logger.error("error",{meta:error.message})
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, error.message || defaultMessage);
        } else {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, defaultMessage);
        }
    }

}
export {
    ForumService
}