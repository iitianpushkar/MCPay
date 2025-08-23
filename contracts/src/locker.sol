// SPDX-License-Identifier: MIT

pragma solidity ^0.8.25;

contract Locker {

    address public owner;
    mapping(address => uint256) public lockedFunds;
    mapping(string orderId => uint256 amount) public orders;

    event FundsLocked(address indexed user, uint256 amount, string orderId);
    event paidResolver(address indexed resolver, uint256 amount);

    modifier onlyRelayer() {
        require(msg.sender == owner, "Not the contract owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function lockFunds(string memory orderId) external payable {
        require(msg.value > 0, "Must send some ether");
        require(orders[orderId] == msg.value, "Order amount mismatch");
        lockedFunds[msg.sender] += msg.value;
        emit FundsLocked(msg.sender, msg.value, orderId);
    }

    function paymentToResolver(string memory orderId, address user, address resolver) external onlyRelayer() {

        require(orders[orderId] > 0, "Order does not exist");
        uint256 amount = orders[orderId];

        lockedFunds[user] -= amount;
        payable(resolver).transfer(amount);
        delete orders[orderId];

        emit paidResolver(resolver, amount);
        
    }

    function createOrder(string memory orderId, uint256 amount) external onlyRelayer() {
        orders[orderId] = amount;
    }
}