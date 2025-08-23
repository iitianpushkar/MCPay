import { FastMCP } from "fastmcp";
import { z } from "zod";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import Stripe from "stripe";
import dotenv from "dotenv";
import axios from "axios";
import { createOrder } from "./contractCalls";
import { lockEvent } from "./eventListeners";
import { parseEther } from "ethers";
import { abi } from "./abi";

dotenv.config({ path: ".././.env" });

const server = new FastMCP({
  name: "Relayer MCP",
  version: "1.0.0",
});

const stripe = new Stripe(process.env.stripe_api_key || "");

const lockerContract = process.env.locker_contract || "";

server.addTool({
  name: "RelayPaymentIntent",
  description: "Relay a payment intent to resolvers",
  parameters: z.object({
    paymentIntent: z.string().describe("The ID of the payment intent to relay"),
  }),
  execute: async (args) => {
    const paymentIntentId = args.paymentIntent;
    try {
      const response = await axios.post("http://localhost:3002/submitIntent", {
        paymentIntentId,
      });

      if (response.data.decision === "YES") {
        console.log("✅ Resolver accepted to pay for:", paymentIntentId);

        const paymentIntent = await stripe.paymentIntents.retrieve(
          paymentIntentId
        );
        const amount = paymentIntent.amount / 100;

        const response = await axios.get(
          "https://api.coingecko.com/api/v3/simple/price",
          {
            params: {
              ids: "sei-network",
              vs_currencies: "usd",
            },
          }
        );

        const price = response.data["sei-network"].usd;
        console.log(`1 SEI = $${price} USD`);
        const amountInSEI = (amount / price).toFixed(6);

        console.log("Amount in SEI:", amountInSEI);

        const hash = await createOrder(
          paymentIntentId,
          parseEther(amountInSEI).toString()
        );
        return `Order created successfully. Order created with hash: ${hash}. Now, lock your equivalent ${amountInSEI} sei in the locker contract with address ${lockerContract} on sei testnet to complete the order
        with orderId: ${paymentIntentId}. 
        The abi is : {
            "type": "function",
            "name": "lockFunds",
            "inputs": [
                {
                    "name": "orderId",
                    "type": "string",
                    "internalType": "string"
                }
            ],
            "outputs": [],
            "stateMutability": "payable"
        } `;
      } else {
        return `Resolver declined to pay.`;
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
app.use(
  "/mcp",
  createProxyMiddleware({
    target: "http://localhost:8081/mcp",
    changeOrigin: true,
    ws: true,
    ignorePath: true,
  })
);

// Start Express server
app.listen(3001, () => {
  console.log("Express proxy running on http://localhost:3001");
  console.log("FastMCP endpoint: http://localhost:3001/mcp");

  // Start listening for lock events
  lockEvent();
  console.log("Listening for lock events...");
});
