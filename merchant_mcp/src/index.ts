import { FastMCP } from "fastmcp";
import { email, z } from "zod";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config({ path: ".././.env" });

const stripe = new Stripe(process.env.stripe_api_key || "");

const server = new FastMCP({
  name: "Merchant MCP",
  version: "1.0.0",
});


server.addTool({
  name: "findProduct",
  description: "Find a product by name",
  parameters: z.object({
    name: z.string().describe("The name of the product to find")
  }),
  execute: async (args) => {
    const name = args.name.toLowerCase();
    const products = await stripe.products.list({ active: true, limit: 100 });
    const match = products.data.find(p => p.name.toLowerCase() === name);

    if (!match) return "No product found.";

    const price = await stripe.prices.list({
      product: match.id,
      active: true,
      limit: 1,
    });
    return `Product ID: ${match.id} , Name: ${match.name}, Description: ${match.description || "No description available"},
     Price: ${price.data[0]?.unit_amount!/100} ${price.data[0]?.currency},see image at: ${match.images[0] || "No image available"}`;
  },
});


server.addTool({
  name: "buyProduct",
  description: "buy a product",
  parameters: z.object({
    id: z.string().describe("The id of the product to buy"),
    email: z.string().optional().describe("The email of the buyer")
  }),
  execute: async (args) => {
    const id = args.id;
    const price = await stripe.prices.list({
      product: id,
      active: true,
      limit: 1,
    });
    
    if (price.data.length === 0) {
      return "No active price found for this product.";
    }


  const paymentIntent = await stripe.paymentIntents.create({
  amount: price.data[0].unit_amount!,
  currency: price.data[0].currency,
  payment_method_types: ['card'],
  receipt_email: args.email || undefined,
});

    return `Payment Intent created successfully. ID: ${paymentIntent.id}. Now complete payment by paying amount: ${paymentIntent.amount!/100} ${paymentIntent.currency}`;
  }
});

// Start the FastMCP server
server.start({
  transportType: "httpStream",
  httpStream: {
    port: 8080,
  },
});

// Create Express server
const app = express();

// Proxy /mcp to FastMCP server
app.use("/mcp", createProxyMiddleware({
  target: "http://localhost:8080/mcp",
  changeOrigin: true,
  ws: true,
  ignorePath: true,
}));

// Start Express server
app.listen(3000, () => {
  console.log("Express proxy running on http://localhost:3000");
  console.log("FastMCP endpoint: http://localhost:3000/mcp");
});
