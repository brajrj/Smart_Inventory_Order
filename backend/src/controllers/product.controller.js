const Food = require('../models/product.model');
const Order = require('../models/order.model');
const { sendStockAlert } = require('../utils/email');
const mongoose = require('mongoose');

const createFood = async (req, res, next) => {
  try {
    const product = new Food(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (err) { next(err); }
};

const getFoods = async (req, res, next) => {
  try {
    const products = await Food.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) { next(err); }
};

const getFood = async (req, res, next) => {
  try {
    const product = await Food.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) { next(err); }
};

const updateFood = async (req, res, next) => {
  try {
    const id = req.params.id;
    const old = await Food.findById(id);
    if (!old) return res.status(404).json({ message: 'Product not found' });

    const updated = await Food.findByIdAndUpdate(id, req.body, { new: true });

    // send alert if stock fell below threshold (and earlier it was >= threshold)
    if (old.stock >= old.threshold && updated.stock < updated.threshold) {
      try { await sendStockAlert(req.user.email, updated); } catch (e) { console.error(e); }
    }

    res.json(updated);
  } catch (err) { next(err); }
};

const deleteFood = async (req, res, next) => {
  try {
    await Food.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
};


const placeOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { items, customerName } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Invalid items' });
    }

    // fetch product details & check stock
    const detailedItems = [];
    for (const it of items) {
      const p = await Food.findById(it.foodId).session(session);
      if (!p) {
        await session.abortTransaction();
        return res.status(400).json({ message: `Product not found: ${it.foodId}` });
      }
      if (p.stock < it.quantity) {
        await session.abortTransaction();
        return res.status(400).json({ message: `Insufficient stock for ${p.name}` });
      }
      detailedItems.push({ product: p, qty: it.quantity });
    }

    // reduce stock
    let totalPrice = 0;
    const orderItems = [];
    for (const di of detailedItems) {
      const p = di.product;
      const qty = di.qty;
      await Food.findByIdAndUpdate(p._id, { $inc: { stock: -qty } }).session(session);
      totalPrice += p.price * qty;
      orderItems.push({ food: p._id, quantity: qty, price: p.price });
    }

    // create order
    const order = new Order({
      items: orderItems.map(i => ({ food: i.food, quantity: i.quantity, price: i.price })),
      totalPrice,
      customerName,
      placedBy: req.user ? req.user._id : null
    });
    await order.save({ session });

    // after commit we can send alerts for any low-stock products
    await session.commitTransaction();
    session.endSession();

    // find products now low and send alerts (non-blocking)
    for (const di of detailedItems) {
      const p = await Food.findById(di.product._id);
      if (p.stock < p.threshold) {
        sendStockAlert(req.user ? req.user.email : process.env.EMAIL_USER, p).catch(e => console.error(e));
      }
    }

    res.status(201).json({ order });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().populate('items.food').populate('placedBy', 'name email').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { next(err); }
};

// Dashboard: top selling products (qty) and sales history grouped by day
const topSelling = async (req, res, next) => {
  try {
    const data = await Order.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.food', qty: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } } } },
      { $sort: { qty: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'foods', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $project: { productId: '$_id', productName: '$product.name', qty: 1, revenue: 1, _id: 0 } }
    ]);
    res.json(data);
  } catch (err) { next(err); }
};

const salesHistory = async (req, res, next) => {
  try {
    const hist = await Order.aggregate([
      { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          totalSales: { $sum: '$totalPrice' },
          orders: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);
    res.json(hist);
  } catch (err) { next(err); }
};

module.exports = {
  createFood, getFoods, getFood, updateFood, deleteFood,
  placeOrder, getOrders, topSelling, salesHistory
};
