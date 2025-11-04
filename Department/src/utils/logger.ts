import { createLogger, format, transports } from "winston";
import { ConsoleTransportInstance, FileTransportInstance } from "winston/lib/winston/transports/index.js";
import util from "util"
import path from "path";
import { fileURLToPath } from 'url';
import * as sourceMapSupport from "source-map-support"

// linking source map support for tracing exact line no of error even after running the build command!
sourceMapSupport.install()

const consoleLogFormat = format.printf((info) => {
    const { level, message, meta = {} } = info;
    const customLevel = level.toUpperCase();
    const customMeta = util.inspect(meta, {
        showHidden: false,
        depth: null,
    });

    return `${customLevel}: ${message}\nMETA ${customMeta}\n`;
});

const fileLogFormat = format.printf((info) => {
    const { level, message, timestamp, meta = {} } = info
    const logMeta: Record<string, any> = {}
    if (meta && typeof meta === 'object') {
        for (const [key, value] of Object.entries(meta)) {
            if (value instanceof Error) {
                logMeta[key] = {
                    name: value.name,
                    message: value.message,
                    stack: value.stack || ""
                }
            } else {
                logMeta[key] = value
            }
        }
    }

    const logData = {
        level: level.toUpperCase(),
        message,
        timestamp,
        meta: logMeta
    }

    return JSON.stringify(logData, null, 4)

})

const consoleTransport = (): Array<ConsoleTransportInstance> => {
    const enviroment = process.env.NODE_ENV || "dev"
    if (enviroment === "dev") {
        return [
            new transports.Console({
                level: "info",
                format: consoleLogFormat,
            })

        ]
    }
    return []
}
const fileTransport = (): Array<FileTransportInstance> => {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    return [
        new transports.File({
            filename: path.join(__dirname, "../", "../", "app_error.log"),
            level: "info",
            format: format.combine(format.timestamp(), fileLogFormat)
        })
    ]
}



export default createLogger({
    defaultMeta: {
        meta: {}
    },
    transports: [
        ...consoleTransport()
        // ...fileTransport()
    ]
})