import { contract } from "./contract";
import axios from "axios";
import { paymentToResolver } from "./contractCalls";
import nodemailer from "nodemailer";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config({ path: ".././.env" });

const stripe = new Stripe(process.env.stripe_api_key || "");

export function lockEvent() {
  contract.on("FundsLocked", async (user, amount, orderId) => {
    console.log(
      `🔒 Funds locked for user: ${user}, Amount: ${amount}, Order ID: ${orderId}`
    );
    try {
      const response = await axios.post("http://localhost:3002/payFiat", {
        orderId,
      });
      if (response.data.success) {
        console.log(`✅ Payment confirmed for Order ID: ${orderId}`);
        try {
          const pi = await stripe.paymentIntents.retrieve(orderId);
          const email = pi.receipt_email;

          const transporter = nodemailer.createTransport({
            service: "gmail",
            secure: true,
            port: 465,
            auth: {
              user: "mcpay1725@gmail.com",
              pass: process.env.app_pass || "",
            },
          });

          const info = await transporter.sendMail({
            from: "mcpay1725@gmail.com",
            to: email || "",
            subject: "Payment receipt",
            text: `Your fiat payment on stripe for order id ${orderId} has been done by our resolver. Soon you will receive the product you ordered.`,
            html: `<p>Your fiat payment on stripe for order id <b>${orderId}</b> has been done by our resolver. Soon you will receive the product you ordered.</p>`,
          });

          console.log("Message sent:", info.messageId);

          const hash = await paymentToResolver(
            orderId,
            user,
            response.data.receiverWallet
          );
          console.log(
            `✅ Payment to resolver successful. Transaction hash: ${hash}`
          );
        } catch (error) {
          console.error(
            `❌ Error paying resolver for Order ID: ${orderId}`,
            error
          );
        }
      } else {
        console.error(`❌ Failed to pay for Order ID: ${orderId}`);
      }
    } catch (error) {
      console.error(`❌ Error paying for Order ID: ${orderId}`, error);
    }
  });
}
