import axios from "axios"
import logger from "./logger.js"



export const publishUserEvents = async (payload: any) => {
    const resolvedPayload = await payload;
     logger.info("payload",{meta:resolvedPayload})
    axios.post("http://localhost:6001/app-events",{payload:resolvedPayload})
}

export const publishChatEvents = async (payload: any) => {
    const resolvedPayload = await payload;
     logger.info("payload",{meta:resolvedPayload})
    axios.post("http://localhost:6006/app-events", { payload:resolvedPayload })
}
