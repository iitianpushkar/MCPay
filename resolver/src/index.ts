import express from "express";
import Stripe from "stripe";
import dotenv from "dotenv";
import readline from "readline";

dotenv.config({ path: ".././.env" });

const app = express();
app.use(express.json());

const stripe = new Stripe(process.env.stripe_api_key || "");
const receiverWallet = process.env.resolver_wallet || "";

function askYesNo(question:any) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(`${question} (y/n): `, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase() === "y");
    });
  });
}

app.post("/submitIntent", async (req, res) => {
  const { paymentIntentId } = req.body;
  console.log("Received payment intent ID:", paymentIntentId);

  // Ask in terminal before proceeding
  const shouldConfirm = await askYesNo(`Confirm payment for ${paymentIntentId}?`);
  if (!shouldConfirm) {
    console.log("❌ Payment not confirmed.");
    return res.json({ decision: "NO" });
  }

  console.log("✅ Accepted to pay for:", paymentIntentId);
  res.json({ decision: "YES" });
});


app.post("/payFiat", async (req, res) => {
  const { user, amount, orderId } = req.body;

  try {
    const confirmed = await stripe.paymentIntents.confirm(orderId, {
      payment_method: "pm_card_visa", 
    });
    console.log("✅ Payment confirmed:", confirmed.id);
    res.json({success: true, receiverWallet: receiverWallet});
  } catch (err: any) {
    console.error("❌ Error confirming payment:", err.message);
    res.status(400).json({ error: err.message });
  }
});

app.listen(3002, () => {
  console.log("Resolver running on http://localhost:3002");
});
