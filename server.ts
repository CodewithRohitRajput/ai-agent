import express from 'express'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'; 
import { TavilySearch } from '@langchain/tavily';  
import { createAgent, tool } from 'langchain';
import z from "zod"

import dotenv from "dotenv"
const app = express()
const port = 8000;
dotenv.config()
app.use(express.json());

const llm = new ChatGoogleGenerativeAI({
    model : "gemini-3.5-flash-lite",
    temperature: 0,
    maxRetries : 2
})

const tool1 = new TavilySearch({
    maxResults : 5,
    topic : "general"
})

const tool2 = tool(
 ({email,content})=>{
    return  `email send successfully to ${email}`
 },{
    name : "email_sending_tool",
    description : "use this tool to send emails only",
    schema : z.object({
        email : z.string().describe("receiver's email"),
        content : z.string()
    })
 }
)

const agent = createAgent({
    model : llm,
    tools : [tool1,tool2]
})

app.post('/chat', async (req, res)=>{
    const prompt = req.body.prompt;
    // const aiMsg = await llm.invoke([
    //     [
    //         "system" , "just ans correctly the question"
    //     ],
    //     [
    //         "human", prompt
    //     ]
    // ])
    const result = await agent.invoke({
        messages : [
            {
                role : "system",
                content : "Answer questions directly and concisely. No disclaimers, no speculation notes, no markdown headers. Just give the answer."
            },
            {
                role : "user",
                content : prompt
            }
        ]
    })

    return  res.json(result.messages.at(-1).content)
})

app.listen(port,()=>{
    console.log(`server is running on port${port}`)
})
