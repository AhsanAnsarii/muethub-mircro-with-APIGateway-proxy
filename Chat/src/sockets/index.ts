

import cookie from "cookie"
import { APIError, STATUS_CODES } from "../utils/app_error.js"
import jwt, { JwtPayload } from "jsonwebtoken"
import { ACCESS_TOKEN_SECRET } from "../config/index.js"
// import { UserService } from "../services/user.service.js"
import { ChatEventEnum } from "../utils/constants.js"
import logger from "../utils/logger.js"
import { Request } from "express"
import { Socket ,Server} from "socket.io"

// const userService = new UserService()
interface customSocket extends Socket{
    user?:any
}

const mountJoinChatEvent = (socket:Socket)=>{
    socket.on(ChatEventEnum.JOIN_CHAT_EVENT,(chat_id:string)=>{
        logger.info("user joined the chat.",{meta:{
            chat_id
        }})
        socket.join(chat_id)
    })
}

const mountParticipantTypingEvent = (socket:Socket)=>{
    socket.on(ChatEventEnum.TYPING_EVENT,(chat_id:string)=>{
        socket.in(chat_id).emit(ChatEventEnum.TYPING_EVENT,chat_id)
    })
}
const mountParticipantStoppedTypingEvent = (socket:Socket)=>{
    socket.on(ChatEventEnum.STOP_TYPING_EVENT,(chat_id:string)=>{
        socket.in(chat_id).emit(ChatEventEnum.STOP_TYPING_EVENT,chat_id)
    })
}

const initializeSocketIO = (io:Server) => {
    return io.on("connection", async (socket:customSocket) => {
        try {
            const cookies = cookie.parse(socket.handshake.headers?.cookie || "")

            let token = cookies.access_token

            if (!token) {
                token = socket.handshake.auth?.token
            }

            if (!token) {
                throw new APIError("API Error", STATUS_CODES.UN_AUTHORISED, "Un-authorized handshake. Token is missing.")
            }
            const decodedToken = jwt.verify(token, ACCESS_TOKEN_SECRET as string) as JwtPayload
            if (!decodedToken) {
                throw new APIError("Invalid request", STATUS_CODES.INVALID_REQUEST, "Access Token expired or used")
            }
            // const user = await userService.getCurrentUser(decodedToken._id)
            // if (!user) {
            //     throw new APIError("Forbidden", STATUS_CODES.UN_AUTHORISED, "Unauthorized request")
            // }
            // socket.user= user

            // socket.join(String(user._id))
            // socket.emit(ChatEventEnum.CONNECTED_EVENT)
            // logger.info("Conneted client user_id",{meta:{
            //     user_id:user._id
            // }})

            // common events that needs to be mounted as the initialization.
            mountJoinChatEvent(socket)
            mountParticipantTypingEvent(socket)
            mountParticipantStoppedTypingEvent(socket)



            socket.on(ChatEventEnum.DISCONNECT_EVENT,()=>{
                logger.info("client has disconnected.",{meta:{
                    user_id:socket.user._id
                }})
                if(socket.user._id){
                    socket.leave(String(socket.user._id))
                }
            })
        } catch (error) {
                const err= error as APIError
                socket.emit(ChatEventEnum.SOCKET_ERROR_EVENT,
                    err?.message || "Something went wrong while connecting to the socket."
                )
        }
    })
}

const emitSocketEvent = (req:Request,roomId:string,event:string,payload:any)=>{
     logger.info(`${event} event`,{meta:{roomId,event,payload}})
    req.app.get("io").in(roomId).emit(event,payload)
}

export {initializeSocketIO,emitSocketEvent}