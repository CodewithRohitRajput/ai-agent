import express from 'express'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';   
import dotenv from "dotenv"
const app = express()
const port = 8000;
dotenv.config()
app.use(express.json());

const llm = new ChatGoogleGenerativeAI({
    model : "gemini-3.5-flash",
    temperature: 0,
    maxRetries : 2
})

app.post('/chat', async (req, res)=>{
    const prompt = req.body.prompt;
    const aiMsg = await llm.invoke([
        [
            "system" , "You are a helpful assistant that translates English to Hindi. Translate the user sentence"
        ],
        [
            "human", prompt
        ]
    ])
     res.json(aiMsg.content)
})

app.listen(port,()=>{
    console.log(`server is running on port${port}`)
})
