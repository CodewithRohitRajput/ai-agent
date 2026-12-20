import express from "express"
import dotenv from "dotenv"
dotenv.config()
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {Client} from "@modelcontextprotocol/client"
import {StdioClientTransport} from "@modelcontextprotocol/client/stdio"

const app = express();
const port = 8000;


app.use(express.json())


const client = new Client({
    name : "client",
    version : "1.0.0"
})

const llm = new ChatGoogleGenerativeAI({
    model : "gemini-2.5-flash-lite"
})


async function start(){
    const transport = new StdioClientTransport({
        command : process.execPath,
        args : ["server.ts"]
    })
    await client.connect(transport)

    const {tools} = await client.listTools()
        llm.bindTools(
            tools.map(t=>({
                type : "function",
                function : {
                    name : t.name,
                    description : t.description,
                    parameters : t.inputSchema
                }
            }))
        )
}



app.listen(port,()=>{
    console.log("server is running ")
})

