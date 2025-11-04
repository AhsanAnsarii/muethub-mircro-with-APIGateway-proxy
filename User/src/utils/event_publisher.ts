import axios from "axios"
import logger from "./logger.js";
import amqplib, { Channel, Connection } from "amqplib";
import { CLOUDAMQP_URL, EXCHANGE_NAME, QUEUE_NAME } from "../config/index.js";




export const publishChatEvents = async (payload: any) => {
    const resolvedPayload = await payload;
    logger.info("payload", { meta: resolvedPayload })
    axios.post("http://localhost:6006/app-events", { payload: resolvedPayload })
}


export const publishDepartmentEvents = async (payload: any) => {
    const resolvedPayload = await payload;
    logger.info("payload", { meta: resolvedPayload })
    axios.post("http://localhost:6004/app-events", { payload: resolvedPayload })
}


export const publishResourceEvents = async (payload: any) => {
    const resolvedPayload = await payload;
    logger.info("payload", { meta: resolvedPayload })
    axios.post("http://localhost:6002/app-events", { payload: resolvedPayload })
}


export const publishForumEvents = async (payload: any) => {
    const resolvedPayload = await payload;
    logger.info("payload", { meta: resolvedPayload })
    axios.post("http://localhost:6003/app-events", { payload: resolvedPayload })
}

export const publishCommunityEvents = async (payload: any) => {
    const resolvedPayload = await payload;
    logger.info("payload", { meta: resolvedPayload })
    axios.post("http://localhost:6005/app-events", { payload: resolvedPayload })
}


// message broker 
//create channel 
export const createChannel = async (): Promise<Channel> => {
  try {
    const connection:Connection = await amqplib.connect(CLOUDAMQP_URL!);
    const channel: Channel = await connection.createChannel(); 
    await channel.assertExchange("my_exchange", "direct", { durable: true });
    return channel;
  } catch (error) {
    throw error;
  }
};

// publish message

export const publishMessage = async (channel:Channel,binding_key:string, message:string) => {
    try {
        channel.publish(EXCHANGE_NAME!,binding_key,Buffer.from(message))
    } catch (error) {
        throw error
    }
}

// subscribe message
export const subscribeMessage = async (channel:Channel, service:string,binding_key:string) => {

    const appQueue=await channel.assertQueue(QUEUE_NAME!)
    channel.bindQueue(appQueue.queue,EXCHANGE_NAME!,binding_key)
    channel.consume(QUEUE_NAME!,(data)=>{
       if(data){
         logger.info("received data",{meta:data?.content.toString()})
        channel.ack(data)
       }

    })
}