import express from "express"
import cors from "cors"
import proxy from "express-http-proxy"

const app = express()

app.use(cors())
app.use(express.json())

app.use("/user",proxy("http://localhost:6001"))
app.use("/resource",proxy("http://localhost:6002"))
app.use("/forum",proxy("http://localhost:6003"))
app.use("/department",proxy("http://localhost:6004"))
app.use("/community",proxy("http://localhost:6005"))
app.use("/chat",proxy("http://localhost:6006"))

app.use("/",(req,res,next)=>{
    res.status(200).json({"msg":"Hello from gateway."})
})
app.listen(6000,()=>{
    console.log("Gateway is listening on port 6000.")
})