import User from "./models/User.js";
import Category from "./models/Category.js";
import Product from "./models/Product.js";
import Cart from "./models/Cart.js";
import Order from "./models/Order.js";
import Payment from "./models/Payment.js";

console.log("All MongoDB Models Loaded Successfully");

console.log("User:", User.modelName);
console.log("Category:", Category.modelName);
console.log("Product:", Product.modelName);
console.log("Cart:", Cart.modelName);
console.log("Order:", Order.modelName);
console.log("Payment:", Payment.modelName);