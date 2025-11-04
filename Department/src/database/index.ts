import connectDB from "./connection.js"
import { BatchRepository } from "./repository/batch.repository.js"
import { DepartmentRepository } from "./repository/department.repository.js"

export  {
    connectDB,
    DepartmentRepository,
    BatchRepository
}