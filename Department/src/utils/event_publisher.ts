import logger from "./logger.js";
import amqplib, { Channel, Connection } from "amqplib";
import { CLOUDAMQP_URL, DEPARTMENT_BINDING_KEY, EXCHANGE_NAME, QUEUE_NAME } from "../config/index.js";
import { DepartmentService } from "../services/department.service.js";


//------------------------message broker---------------------------------- 
//create channel 
export const createChannel = async (): Promise<Channel> => {
  try {
    const connection:Connection = await amqplib.connect(CLOUDAMQP_URL!);
    const channel: Channel = await connection.createChannel(); 
    await channel.assertExchange(EXCHANGE_NAME!, "direct", { durable: true });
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
export interface SubscribableService {
  SubscribeEvents: (payload: string) => void | Promise<void>;
}
// subscribe message
export const subscribeMessage = async (channel: Channel, service:SubscribableService) => {

    const appQueue = await channel.assertQueue(QUEUE_NAME!)
    channel.bindQueue(appQueue.queue, EXCHANGE_NAME!,DEPARTMENT_BINDING_KEY!)
    channel.consume(QUEUE_NAME!, (data) => {
        if (data) {
            logger.info("received data", { meta: data?.content.toString() })
            service.SubscribeEvents(data.content.toString())
            channel.ack(data)
        }

    })
}