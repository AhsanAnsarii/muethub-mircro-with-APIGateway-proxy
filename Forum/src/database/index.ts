import connectDB from "./connection.js"
import { questionRepository } from "./repository/question.repository.js"
import { answerRepository } from "./repository/answer.repository.js"


export  {
    connectDB,
    questionRepository,
    answerRepository,
}