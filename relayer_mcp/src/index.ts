import { FastMCP } from "fastmcp";
import { z } from "zod";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import Stripe from "stripe";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config({ path: ".././.env" });

const server = new FastMCP({
  name: "Relayer MCP",
  version: "1.0.0",
});


server.addTool({
  name: "RelayPaymentIntent",
  description: "Relay a payment intent to resolvers",
  parameters: z.object({
    paymentIntent: z.string().describe("The ID of the payment intent to relay")
  }),
  execute: async (args) => {
    const paymentIntentId = args.paymentIntent;
    try {
      const response = await axios.post("http://localhost:3002/submitIntent", {
        paymentIntentId,
      });

      if (response.status === 200) {
        return `Payment intent ${paymentIntentId} relayed successfully.`;
      } else {
        return `Failed to relay payment intent: ${response.statusText}`;
      }
    } catch (error: any) {
      return `Error relaying payment intent: ${error.message}`;
    }
  },
});

// Start the FastMCP server
server.start({
  transportType: "httpStream",
  httpStream: {
    port: 8081,
  },
});

// Create Express server
const app = express();

// Proxy /mcp to FastMCP server
app.use("/mcp", createProxyMiddleware({
  target: "http://localhost:8081/mcp",
  changeOrigin: true,
  ws: true,
  ignorePath: true,
}));

// Start Express server
app.listen(3001, () => {
  console.log("Express proxy running on http://localhost:3001");
  console.log("FastMCP endpoint: http://localhost:3001/mcp");
});
