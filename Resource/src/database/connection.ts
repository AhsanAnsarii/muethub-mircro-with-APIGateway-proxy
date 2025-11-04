import mongoose from "mongoose"
import {MONGODB_URI,DB_NAME} from "../config/index.js"
 

const connectDB = async ()=>{
    try {
        const connectionInstance = await mongoose.connect(`${MONGODB_URI}/${DB_NAME}`)
        console.log("MongoDB connection !! DB host ",connectionInstance.connection.host);

    } catch (error) {
        console.log("connection failed due to ",error)
        process.exit(1)
    }
}

export default connectDB