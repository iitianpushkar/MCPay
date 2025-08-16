import { ethers } from "ethers";
import dotenv from "dotenv";
import {contract} from "./contract";

dotenv.config({ path: ".././.env" });


export async function createOrder(orderId: string, amount: number) {

    try {
          
    const tx = await contract.createOrder(orderId, amount);
    console.log("Creating order with ID:", orderId, "and amount:", amount);
    await tx.wait();
    console.log("Order created successfully:", tx.hash);

    return tx.hash;
   }   
    catch(err:any){
      console.error("❌ Failed to create order:", err);
    };
}


export async function paymentToResolver(orderId: string, resolver: string) {

    try {
        const tx = await contract.paymentToResolver(orderId, resolver);
        console.log("Paying resolver for order ID:", orderId);
        await tx.wait();
        console.log("Payment to resolver successful:", tx.hash);
        return tx.hash;
    } catch (err: any) {
        console.error("❌ Failed to pay resolver:", err);
        throw err;
    }

}