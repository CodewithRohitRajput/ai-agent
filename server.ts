import express from 'express'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'; 
import { TavilySearch } from '@langchain/tavily';  
import { createAgent, tool } from 'langchain';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import {Command, MessagesAnnotation, StateGraph, MemorySaver, interrupt } from '@langchain/langgraph';
import z from "zod"
import dotenv from "dotenv"


const app = express()
const port = 8000;
dotenv.config()
app.use(express.json());




const tool1 = new TavilySearch({
    maxResults : 5,
    topic : "general"
})

const tool2 = tool(
 ({email,content})=>{
    const decision = interrupt({
        message : "do you want to approve this mail ?",
        email : email,
        content : content
    })
    if(!decision.approved){
        return "email rejected. It was not sent"
    }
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

const client = new MongoClient("mongodb://localhost:27017/ai-agent-lr")
const checkpointer = new MongoDBSaver({client})

// langraph

const tools = [tool1,tool2]

const llm = new ChatGoogleGenerativeAI({
    model : "gemini-3.5-flash-lite",
    temperature: 0,
    maxRetries : 2
}).bindTools(tools)

const toolNode = new ToolNode(tools)

const agentNode = async (state : any) => {
    const result = await llm.invoke(
        state.messages
    )
    return {
        messages : [result]
    }
}

const shouldContinue = (state : any) => {

    if(state.messages[state.messages.length-1].tool_calls.length > 0){
        return "toolNode"
    }else{
        return "__end__"
    }
}

const graph = new StateGraph(MessagesAnnotation)
.addNode("agentNode", agentNode)
.addNode("toolNode", toolNode)
.addEdge("__start__","agentNode")
.addConditionalEdges("agentNode",shouldContinue)
.addEdge("toolNode","agentNode")
.compile({checkpointer})

// const agent = createAgent({
//     model : llm,
//     tools : [tool1,tool2]
// })

app.post('/chat', async (req, res)=>{
    const prompt = req.body.prompt;
 
    // const result = await agent.invoke({
    //     messages : [
    //         {
    //             role : "system",
    //             content : "Answer questions directly and concisely. No disclaimers, no speculation notes, no markdown headers. Just give the answer."
    //         },
    //         {
    //             role : "user",
    //             content : prompt
    //         }
    //     ]
    // })

    const result = await graph.invoke({
        messages : [
            {
                 role : "user",
                 content : prompt
            }
        ]
    },
    {
        configurable : {thread_id : "user_123"}
    }
)




    return  res.json(result.messages.at(-1).content)
})


app.post('/approve', async(req,res)=>{

    const {approved} = req.body;

    const result = await graph.invoke(
        new Command({
            resume : {
                approved : approved
            }
        }),
        {
            configurable : {
                thread_id : "user_123"
            }
        }
    )
    return res.json(result)
})

app.listen(port,()=>{
    console.log(`server is running on port${port}`)
})
