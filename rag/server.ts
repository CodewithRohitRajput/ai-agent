import express from 'express'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'; 
  import { QdrantVectorStore } from "@langchain/qdrant";
import { OpenAIEmbeddings } from "@langchain/openai";
import { createAgent, tool } from 'langchain';
import z from "zod"
import dotenv from "dotenv"
import fs from "fs"
import {PDFParse} from "pdf-parse"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"

const app = express()
const port = 8000;
dotenv.config()
app.use(express.json());

const model = new ChatGoogleGenerativeAI({
    model : "google-2.5-flash-lite"
})

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});

const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
  url: process.env.QDRANT_URL,
  collectionName: "langchainjs-testing",
   apiKey:process.env.QDRANT_API_KEY
});


const upload = async () => {
    const pdfPath = './'
    const buffer = fs.readFileSync(pdfPath)
    const pdfResult = new PDFParse({data : buffer})
    const result = await pdfResult.getText()
    const text = result.text
    const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 100, chunkOverlap: 0 })
    const docs = splitter.createDocuments([text])
    await vectorStore.addDocuments(docs)
}

app.post('/chat', async (req,res)=>{
    const {prompt} = req.body;
    const docs = await vectorStore.similaritySearch(prompt,5)
    const context = docs.map(doc => doc.pageContent).join("/n")
    const result = await model.invoke([
        {
            role : "system",
            content : `you are a rag assistant and use this context ${context}`
        },
        {
            role : "human",
            content : prompt
        }
    ])
    return res.json(result.content)
})


app.listen(port,()=>{
    console.log(`server is running on port${port}`)
})
