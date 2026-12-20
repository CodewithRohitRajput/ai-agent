import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio, StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';



const server = new McpServer({
    name : "caculator",
    version : "1.0.0"
})

server.registerTool(
    "addition",
    {
        description : "use this tool for addition of 2 numbers",
        inputSchema : z.object({
            a : z.number(),
            b : z.number()
        })
    },
    async({a,b}) => {
        return {
            content : [
                {
                    type : "text",
                    text  : `sum using this mcp tool is ${a+b}`
                }
            ]
        }
    }
)


const transport = new StdioServerTransport()
server.connect(transport)