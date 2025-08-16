import {contract} from "./contract";
import axios from "axios";
import { paymentToResolver } from "./contractCalls";

export function lockEvent() {
      contract.on('FundsLocked', async (user, amount, orderId) => {
        console.log(`🔒 Funds locked for user: ${user}, Amount: ${amount}, Order ID: ${orderId}`);  
        try {
          const response = await axios.post("http://localhost:3002/payFiat", {
            user,
            amount,
            orderId,
          });
          if (response.data.success) {
            console.log(`✅ Payment confirmed for Order ID: ${orderId}`);
            try {
                const hash = await paymentToResolver(orderId, response.data.receiverWallet);
                console.log(`✅ Payment to resolver successful. Transaction hash: ${hash}`);
                
            } catch (error) {
                console.error(`❌ Error paying resolver for Order ID: ${orderId}`, error);  
            }

          } else {
            console.error(`❌ Failed to pay for Order ID: ${orderId}`);
          }
        } catch (error) {
          console.error(`❌ Error paying for Order ID: ${orderId}`, error);
        }
    });
  }